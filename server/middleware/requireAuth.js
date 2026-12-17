import { ensureDatabaseReady, getStore } from '../db/pool.js';
import { verifyAuthToken } from '../utils/auth.js';

export const ADMIN_ROLES = new Set(['super_admin', 'admin', 'hr_admin', 'ops_admin']);
export const APPROVER_ROLES = new Set(['super_admin', 'admin', 'hr_admin', 'ops_admin', 'manager']);

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }

  try {
    await ensureDatabaseReady();
    const user = await getStore().getUserById(payload.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User account is inactive or no longer exists.' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || !ADMIN_ROLES.has(req.user.role)) {
    return res.status(403).json({ error: 'Administrator privileges are required for this action.' });
  }
  next();
}

export function requireApprover(req, res, next) {
  if (!req.user || !APPROVER_ROLES.has(req.user.role)) {
    return res.status(403).json({ error: 'Manager or Admin approval privileges are required.' });
  }
  next();
}
