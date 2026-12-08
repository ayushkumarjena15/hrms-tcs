import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { signAuthToken } from '../utils/auth.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    const status = await getStore().getDbStatus();
    res.json({ ok: true, ...status });
  })
);

router.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const { identifier, email, password } = req.body || {};
    const result = await getStore().authenticateUser(identifier || email, password);
    if (result.error) {
      return res.status(401).json({ error: result.error });
    }
    const token = signAuthToken(result.user);
    res.json({ token, user: result.user });
  })
);

router.post(
  '/auth/register',
  asyncHandler(async (req, res) => {
    const result = await getStore().registerUser(req.body || {});
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }
    const token = signAuthToken(result.user);
    res.status(201).json({ token, user: result.user });
  })
);

router.post('/auth/logout', (_req, res) => {
  res.json({ ok: true });
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post(
  '/auth/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    const result = await getStore().changePassword(req.user.id, currentPassword, newPassword);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }
    res.json({ ok: true });
  })
);

export default router;
