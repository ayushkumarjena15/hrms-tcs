import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { AUTH_SECRET } from '../config.js';

const scrypt = promisify(crypto.scrypt);
// 'database' is the extra key that opens the database console after the password is entered again.
// 'demo' is a session opened with a demo button, without a password.
const TOKEN_TTL_MS = { session: 12 * 60 * 60 * 1000, demo: 12 * 60 * 60 * 1000, database: 30 * 60 * 1000 };

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scrypt(String(password), salt, 64);
  return `${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = await scrypt(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  return derived.length === storedBuf.length && crypto.timingSafeEqual(derived, storedBuf);
}

/** One-time password that HR hands over. Leaves out look-alike characters. */
export function createTemporaryPassword() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 14 }, () => chars[crypto.randomInt(chars.length)]).join('');
}

function signature(payloadB64) {
  return crypto.createHmac('sha256', AUTH_SECRET).update(payloadB64).digest();
}

/** sessionVersion changes with every password change, which ends older sessions. */
export function signAuthToken(user, sessionVersion, use = 'session') {
  const payload = { sub: user.id, sv: sessionVersion, use, exp: Date.now() + TOKEN_TTL_MS[use] };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${payloadB64}.${signature(payloadB64).toString('base64url')}`;
}

export function verifyAuthToken(token, use = 'session') {
  const [payloadB64, sigB64, extra] = String(token || '').split('.');
  if (!payloadB64 || !sigB64 || extra !== undefined) return null;

  const given = Buffer.from(sigB64, 'base64url');
  const expected = signature(payloadB64);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    return payload?.sub && payload.use === use && payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}
