import React, { useEffect, useState } from 'react';
import { BadgeCheck, Mail } from 'lucide-react';

const onlyDigits = (value) => String(value || '').replace(/\D/g, '');
const lastTen = (value) => onlyDigits(value).slice(-10);
const sameEmail = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

/** Confirms a mobile/emergency number and email together, with a code sent to the email. */
export default function ContactVerification({
  mobile,
  email,
  verifiedContact,
  onSendCode,
  onVerifyCode,
  onVerified,
  contactLabel = 'Mobile number and email',
  emailHint = 'We send a code to your personal email.',
  sendDisabled = false,
  sendDisabledNote = '',
}) {
  const [sent, setSent] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const matches = (contact) => Boolean(contact) && contact.mobile === lastTen(mobile) && sameEmail(contact.email, email);

  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    run(async () => {
      const result = await onSendCode({ mobile, email });
      setSent(result);
      setCode('');
      setWait(result.resendSeconds);
    });

  const verify = () =>
    run(async () => {
      await onVerifyCode(code);
      setSent(null);
      await onVerified?.();
    });

  if (matches(verifiedContact)) {
    return (
      <div className="pf-verify done" role="status">
        <BadgeCheck size={18} />
        <span>
          <strong>{contactLabel} verified</strong>
          <small>Verified by email OTP on {new Date(verifiedContact.verifiedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</small>
        </span>
      </div>
    );
  }

  // After a change to the number or email, the old code no longer belongs to what is on the screen.
  const waitingForCode = matches(sent);
  return (
    <div className="pf-verify" data-untracked>
      <Mail size={18} />
      <div className="pf-verify-body">
        <strong>{waitingForCode ? `Enter the 6-digit code ${sent.testCode ? 'for' : 'sent to'} ${sent.email}` : `${contactLabel} are not verified`}</strong>
        {waitingForCode ? (
          <>
            <div className="pf-verify-row">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                aria-label="6-digit code"
                value={code}
                onChange={(e) => setCode(onlyDigits(e.target.value))}
                onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && !busy && verify()}
              />
              <button type="button" className="btn-primary btn-sm-pad" onClick={verify} disabled={busy || code.length !== 6}>
                Verify
              </button>
              <button type="button" className="btn-outline btn-sm" onClick={send} disabled={busy || wait > 0}>
                {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
              </button>
            </div>
            {sent.testCode ? (
              <small className="pf-verify-test">
                Test mode: no email was sent. Your code is <b>{sent.testCode}</b>
              </small>
            ) : (
              <small>The code works for {sent.validMinutes} minutes. Check the spam folder too.</small>
            )}
          </>
        ) : (
          <div className="pf-verify-row">
            <button
              type="button"
              className="btn-primary btn-sm-pad"
              onClick={send}
              disabled={busy || sendDisabled || lastTen(mobile).length !== 10 || !email}
            >
              {busy ? 'Sending...' : 'Send OTP to email'}
            </button>
            <small>{sendDisabled && sendDisabledNote ? sendDisabledNote : emailHint}</small>
          </div>
        )}
        {error && <p className="pf-verify-error" role="alert">{error}</p>}
      </div>
    </div>
  );
}
