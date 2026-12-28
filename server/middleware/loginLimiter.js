import { httpError } from '../utils/httpError.js';

const WINDOW_MINUTES = 5;
const MAX_KEYS = 50000;

// Wrong passwords allowed in the window. The network limit is high because an office shares one address.
const LIMITS = { pair: 5, account: 20, network: 300 };

const failures = new Map();

function keysFor(req, identifier) {
  const account = String(identifier).trim().toLowerCase();
  return [
    [`pair:${req.ip}|${account}`, LIMITS.pair],
    [`account:${account}`, LIMITS.account],
    [`network:${req.ip}`, LIMITS.network],
  ];
}

function current(key) {
  const entry = failures.get(key);
  if (entry && entry.until <= Date.now()) {
    failures.delete(key);
    return null;
  }
  return entry || null;
}

/** Counts the attempt first, so many requests sent at once cannot slip past the limit. */
export function startLoginAttempt(req, identifier) {
  const keys = keysFor(req, identifier);
  if (keys.some(([key, limit]) => (current(key)?.count || 0) >= limit)) {
    throw httpError(429, `Too many wrong passwords. Please wait ${WINDOW_MINUTES} minutes and try again.`);
  }
  if (failures.size > MAX_KEYS) {
    for (const key of failures.keys()) current(key);
  }
  for (const [key] of keys) {
    const entry = current(key) || { count: 0, until: Date.now() + WINDOW_MINUTES * 60 * 1000 };
    entry.count += 1;
    failures.set(key, entry);
  }
  return function succeeded() {
    for (const [key] of keys) {
      const entry = failures.get(key);
      if (!entry) continue;
      if (key.startsWith('pair:')) failures.delete(key);
      else entry.count -= 1;
    }
  };
}
