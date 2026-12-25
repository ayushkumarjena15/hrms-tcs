import crypto from 'node:crypto';
import { AUTH_SECRET, DEMO_MODE } from '../../config.js';
import { httpError } from '../../utils/httpError.js';
import { isEmailConfigured, sendEmail } from '../../utils/mailer.js';
import { cleanEmail } from './authRepo.js';

const MINUTE = 60 * 1000;
const CODE_TTL = 5 * MINUTE;
const RESEND_WAIT = MINUTE;
const SEND_WINDOW = 60 * MINUTE;
const MAX_SENDS = 5;
const MAX_TRIES = 5;

/** Indian mobile number as 10 digits. Accepts spaces, dashes and +91 or 0 in front. */
function cleanMobile(value) {
  const digits = String(value || '').replace(/[\s-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '');
  if (!/^[6-9]\d{9}$/.test(digits)) throw httpError(400, 'Please enter a valid 10-digit mobile number.');
  return digits;
}

function cleanRecipient(value) {
  const email = cleanEmail(value);
  if (email.length > 254 || /[,;<>"()]/.test(email)) throw httpError(400, 'Please enter a valid email address.');
  return email;
}

// Keyed with the server secret, so a copy of the database is not enough to find the 6 digits.
const hashCode = (employeeId, code) =>
  crypto.createHmac('sha256', AUTH_SECRET).update(`contact-code|${employeeId}|${code}`).digest('hex');

export function mapVerifiedContact(row) {
  if (!row?.verified_at) return null;
  return { mobile: row.verified_mobile, email: row.verified_email, verifiedAt: Number(row.verified_at) };
}

/** Mobile number and email of an employee, confirmed with a code sent to that email. */
export function createContactRepository(driver) {
  async function sendContactCode(employeeId, body) {
    const mobile = cleanMobile(body.mobile);
    const email = cleanRecipient(body.email);
    const testMode = !isEmailConfigured();
    if (testMode && !DEMO_MODE) throw httpError(409, 'Email sending is not set up yet. Please tell HR.');

    const code = String(crypto.randomInt(1000000)).padStart(6, '0');
    const hash = hashCode(employeeId, code);
    const now = Date.now();
    // One statement checks the limits and saves, so many requests at once cannot send more emails.
    const saved = await driver.get(
      `INSERT INTO contact_verifications (employee_id, mobile, email, code_hash, expires_at, tries, sent_at, window_start, sends)
       VALUES ($1, $2, $3, $4, $5, 0, $6, $6, 1)
       ON CONFLICT (employee_id) DO UPDATE SET
         mobile = EXCLUDED.mobile, email = EXCLUDED.email, code_hash = EXCLUDED.code_hash,
         expires_at = EXCLUDED.expires_at, tries = 0, sent_at = EXCLUDED.sent_at,
         window_start = CASE WHEN contact_verifications.window_start <= $8 THEN EXCLUDED.window_start ELSE contact_verifications.window_start END,
         sends = CASE WHEN contact_verifications.window_start <= $8 THEN 1 ELSE contact_verifications.sends + 1 END
       WHERE contact_verifications.sent_at <= $7
         AND (contact_verifications.window_start <= $8 OR contact_verifications.sends < $9)
       RETURNING employee_id`,
      [employeeId, mobile, email, hash, now + CODE_TTL, now, now - RESEND_WAIT, now - SEND_WINDOW, MAX_SENDS]
    );
    if (!saved) {
      throw httpError(429, `Please wait a minute before asking for a new code. At most ${MAX_SENDS} codes are sent in one hour.`);
    }

    const result = { mobile, email, validMinutes: CODE_TTL / MINUTE, resendSeconds: RESEND_WAIT / 1000 };
    if (testMode) return { ...result, testCode: code };
    try {
      await sendEmail({
        to: email,
        subject: `${code} is your HRMS Portal code`,
        text: `Your code is ${code}\n\nIt confirms the mobile number ending in ${mobile.slice(-4)} and this email address. It works for ${CODE_TTL / MINUTE} minutes.\n\nNever share this code. If you did not ask for it, ignore this email.`,
      });
    } catch (err) {
      console.error('[HRMS Email] Code not sent:', err.message);
      await driver.run('UPDATE contact_verifications SET code_hash = NULL, sent_at = 0 WHERE employee_id = $1 AND code_hash = $2', [
        employeeId,
        hash,
      ]);
      throw httpError(422, 'The email could not be sent. Check the address and try again.');
    }
    return result;
  }

  async function verifyContactCode(employeeId, code) {
    // The try is counted before the code is compared, so guesses sent at once are all counted.
    const row = await driver.get(
      `UPDATE contact_verifications SET tries = tries + 1
       WHERE employee_id = $1 AND code_hash IS NOT NULL AND expires_at > $2 AND tries < $3
       RETURNING code_hash, tries`,
      [employeeId, Date.now(), MAX_TRIES]
    );
    if (!row) throw httpError(400, 'This code has expired. Please send a new one.');

    const given = hashCode(employeeId, String(code).trim());
    if (!crypto.timingSafeEqual(Buffer.from(given), Buffer.from(row.code_hash))) {
      const left = MAX_TRIES - Number(row.tries);
      throw httpError(400, left > 0 ? `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Wrong code. Please send a new one.');
    }
    const verified = await driver.get(
      `UPDATE contact_verifications SET verified_mobile = mobile, verified_email = email, verified_at = $2, code_hash = NULL
       WHERE employee_id = $1 AND code_hash = $3
       RETURNING verified_mobile, verified_email, verified_at`,
      [employeeId, Date.now(), row.code_hash]
    );
    if (!verified) throw httpError(400, 'This code has expired. Please send a new one.');
    return mapVerifiedContact(verified);
  }

  return { sendContactCode, verifyContactCode };
}
