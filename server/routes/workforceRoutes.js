import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAdmin } from '../middleware/requireAuth.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

router.get(
  '/bootstrap',
  asyncHandler(async (_req, res) => {
    const payload = await getStore().getBootstrap();
    res.json(payload);
  })
);

router.post(
  '/db/reset',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const data = await getStore().resetAndReseed();
    res.json({ ok: true, data });
  })
);

router.post(
  '/employees',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { name, designation, department, email } = req.body || {};
    if (!name || !designation || !department || !email) {
      return res.status(400).json({ error: 'Name, designation, department, and email are required.' });
    }
    const created = await getStore().addEmployee(req.body);
    res.status(201).json(created);
  })
);

router.patch(
  '/profile/:personaKey',
  asyncHandler(async (req, res) => {
    const { personaKey } = req.params;
    if (!['employee', 'admin'].includes(personaKey)) {
      return res.status(400).json({ error: 'Invalid personaKey' });
    }
    if (personaKey === 'admin' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'HR Admin privileges required.' });
    }
    const profileData = await getStore().saveProfile(personaKey, req.body || {});
    res.json({ personaKey, profileData });
  })
);

router.post(
  '/attendance/punch',
  asyncHandler(async (req, res) => {
    const { action } = req.body || {};
    if (!['IN', 'OUT'].includes(action)) {
      return res.status(400).json({ error: 'action must be IN or OUT' });
    }
    const updated = await getStore().punchAttendance(req.body);
    res.json(updated);
  })
);

router.post(
  '/attendance/regularizations',
  asyncHandler(async (req, res) => {
    const { mode, dates, reason } = req.body || {};
    if (!mode || !Array.isArray(dates) || dates.length === 0 || !reason) {
      return res.status(400).json({ error: 'mode, dates array, and reason are required.' });
    }
    const created = await getStore().submitRegularization(req.body);
    res.status(201).json(created);
  })
);

router.delete(
  '/attendance/regularizations/:id',
  asyncHandler(async (req, res) => {
    const result = await getStore().deleteRegularization(req.params.id);
    res.json(result);
  })
);

export default router;
