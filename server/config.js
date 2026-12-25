import 'dotenv/config';

const OLD_PUBLIC_SECRET = 'trusent-hrms-dev-secret-change-in-production';
const list = (name) => (process.env[name] || '').split(',').map((v) => v.trim()).filter(Boolean);

// Punch times and dates are in Indian time, also on servers that run in another time zone.
process.env.TZ = 'Asia/Kolkata';

export const AUTH_SECRET = (process.env.AUTH_SECRET || '').trim();
export const CORS_ORIGINS = list('CORS_ORIGINS');
/** Deployed on Vercel. False for "vercel dev" on this computer. */
export const ON_VERCEL = ['production', 'preview'].includes(process.env.VERCEL_ENV);
// Vercel replaces X-Forwarded-For with the visitor's real address, so there is always one trusted proxy.
export const TRUST_PROXY = Number(process.env.TRUST_PROXY || (ON_VERCEL ? 1 : 0));

/** Mailbox that sends verification codes. Without it, contact details cannot be verified. */
export const EMAIL = {
  host: (process.env.EMAIL_HOST || 'smtp.gmail.com').trim(),
  port: Number(process.env.EMAIL_PORT || 465),
  user: (process.env.EMAIL_USER || '').trim(),
  password: (process.env.EMAIL_PASSWORD || '').trim(),
};

/** Stops the server from starting with settings that would let people in. */
export function assertSafeConfig() {
  if (AUTH_SECRET.length < 32 || AUTH_SECRET === OLD_PUBLIC_SECRET) {
    throw new Error(
      'AUTH_SECRET is missing or too weak. Run "npm run setup" in the project folder, or set a random value of 32+ characters in server/.env.'
    );
  }
  if (ON_VERCEL && !(process.env.DATABASE_URL || '').trim()) {
    throw new Error('DATABASE_URL is missing. Vercel does not keep files, so the SQLite database would lose its data.');
  }
}
