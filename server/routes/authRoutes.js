import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAdmin, requireAuth } from '../middleware/requireAuth.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    const db = await getStore().getDbStatus();
    res.json({ ok: true, db });
  })
);

router.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const identifier = req.body.identifier || req.body.email || req.body.employeeId || '';
    const password = req.body.password || '';
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email/Employee ID and password are required.' });
    }
    const result = await getStore().authenticateUser(identifier, password);
    if (!result) {
      return res.status(401).json({ error: 'Invalid credentials or inactive account.' });
    }
    res.json(result);
  })
);

router.post(
  '/auth/sso',
  asyncHandler(async (req, res) => {
    const { provider, email, roleHint } = req.body;
    if (!email && !roleHint) {
      return res.status(400).json({ error: 'Corporate SSO email or workspace identity is required.' });
    }
    const result = await getStore().ssoLogin({ provider, email, roleHint });
    res.json(result);
  })
);

router.post(
  '/auth/register',
  asyncHandler(async (req, res) => {
    const { name, email, employeeId, designation, department, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Full name, corporate email, and password are required.' });
    }
    const result = await getStore().registerUser({
      name,
      email,
      employeeId,
      designation,
      department,
      password,
      role,
    });
    res.status(201).json(result);
  })
);

router.get(
  '/auth/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  })
);

router.post(
  '/auth/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Valid current password and new password (min 6 chars) required.' });
    }
    const out = await getStore().changePassword(req.user.id, currentPassword, newPassword);
    res.json(out);
  })
);

router.get(
  '/users',
  requireAuth,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const users = await getStore().listUsers();
    res.json({ users });
  })
);

router.patch(
  '/users/:id/role',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { role, isActive, designation, department } = req.body;
    const user = await getStore().updateUserRole(req.params.id, { role, isActive, designation, department });
    res.json({ user });
  })
);

export default router;
