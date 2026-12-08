import { ensureDatabaseReady } from '../db/pool.js';

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export async function ensureReady(_req, _res, next) {
  try {
    await ensureDatabaseReady();
    next();
  } catch (err) {
    next(err);
  }
}
