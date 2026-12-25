import { DEMO_MODE } from '../config.js';
import { getStore } from '../db/pool.js';
import { verifyAuthToken } from '../utils/auth.js';

export const ADMIN_ROLES = new Set(['super_admin', 'hr_admin']);
export const APPROVER_ROLES = new Set(['super_admin', 'hr_admin', 'manager']);

/** Allows a signed-in person who still has to replace a temporary password. */
export async function requireSession(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const demo = DEMO_MODE ? verifyAuthToken(token, 'demo') : null;
  const payload = demo || verifyAuthToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
  try {
    const user = await getStore().getSessionUser(payload.sub, payload.sv);
    if (!user) {
      return res.status(401).json({ error: 'Session expired or account inactive. Please sign in again.' });
    }
    // Nobody typed a password for a demo session, so it is not asked to replace a temporary one.
    req.user = demo ? { ...user, mustChangePassword: false } : user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req, res, next) {
  requireSession(req, res, (err) => {
    if (err) return next(err);
    if (req.user.mustChangePassword) {
      return res.status(403).json({ error: 'Please set your own password first.', code: 'PASSWORD_CHANGE_REQUIRED' });
    }
    next();
  });
}

function requireRole(isAllowed, message) {
  return (req, res, next) => (isAllowed(req.user?.role) ? next() : res.status(403).json({ error: message }));
}

export const requireSuperAdmin = requireRole(
  (role) => role === 'super_admin',
  'Only a Super Admin can do this.'
);
export const requireAdmin = requireRole(
  (role) => ADMIN_ROLES.has(role),
  'Administrator privileges are required for this action.'
);
export const requireApprover = requireRole(
  (role) => APPROVER_ROLES.has(role),
  'Manager or Admin approval privileges are required.'
);
