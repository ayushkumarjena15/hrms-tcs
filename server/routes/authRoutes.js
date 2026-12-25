import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { startLoginAttempt } from '../middleware/loginLimiter.js';
import { requireAdmin, requireAuth, requireSession } from '../middleware/requireAuth.js';
import { asyncHandler, resolveCompanyScope } from './routeHelpers.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true }));

router.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const { employeeCode, password } = req.body;
    if (typeof employeeCode !== 'string' || typeof password !== 'string' || !employeeCode || !password) {
      return res.status(400).json({ error: 'Employee code and password are required.' });
    }
    if (employeeCode.includes('@')) {
      return res.status(400).json({ error: 'Please use your employee code, not your email.' });
    }
    const succeeded = startLoginAttempt(req, employeeCode);
    const result = await getStore().authenticateUser(employeeCode, password);
    if (!result) {
      return res.status(401).json({ error: 'Wrong employee code or password, or the account is inactive.' });
    }
    succeeded();
    res.json(result);
  })
);

router.post(
  '/auth/password',
  requireSession,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({ error: 'Current and new password are required.' });
    }
    const succeeded = startLoginAttempt(req, req.user.employeeId);
    const out = await getStore().changePassword(req.user.id, currentPassword, newPassword);
    succeeded();
    res.json(out);
  })
);

router.post(
  '/auth/tutorial-done',
  requireAuth,
  asyncHandler(async (req, res) => {
    await getStore().finishTutorial(req.user.id);
    res.json({ tutorialDone: true });
  })
);

router.get(
  '/users',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    res.json({ users: await getStore().listUsers(activeCompanyId, req.user.role) });
  })
);

router.patch(
  '/users/:id/role',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    res.json({ user: await getStore().updateUserRole(req.user, req.params.id, req.body.role, activeCompanyId) });
  })
);

export default router;
