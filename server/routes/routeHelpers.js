import { ensureDatabaseReady, getStore } from '../db/pool.js';
import { httpError } from '../utils/httpError.js';

export function asyncHandler(fn) {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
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

export async function resolveCompanyScope(req) {
  const requested =
    (typeof req.query?.companyId === 'string' && req.query.companyId) ||
    req.get('x-company-id') ||
    '';
  return getStore().resolveActiveCompany(req.user, requested);
}

/** The decision sent by an approver. */
export function readDecision(req) {
  if (!['Approved', 'Rejected'].includes(req.body.status)) throw httpError(400, 'Decision is not valid.');
  return req.body.status;
}

/** Where the device was at the moment of the punch, rounded to about 10 cm. */
export function readPlace(body) {
  const { latitude, longitude, accuracy } = body;
  const valid =
    [latitude, longitude, accuracy].every(Number.isFinite) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180 &&
    accuracy >= 0;
  if (!valid) throw httpError(400, 'Your location is needed to punch in or out. Allow location and try again.');
  return { latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)), accuracy: Math.round(accuracy) };
}

/** Whole days between 1 and 366. */
/** A real calendar day as YYYY-MM-DD. */
export function readDate(value) {
  const text = String(value || '');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T00:00:00Z`) : null;
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) throw httpError(400, 'Date is not valid.');
  return text;
}

export function readDays(value) {
  const days = Number(value ?? 1);
  if (!Number.isInteger(days) || days < 1 || days > 366) throw httpError(400, 'Number of days is not valid.');
  return days;
}
