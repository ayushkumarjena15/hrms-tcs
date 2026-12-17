import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { applyAttendanceRuleCommand } from '../db/repositories/governanceRepo.js';
import { DEFAULT_ATTENDANCE_CONFIG } from '../db/repositories/seedRepo.js';
import { requireAdmin } from '../middleware/requireAuth.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

router.post(
  '/announcements',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { title, tag, body } = req.body;
    if (!title || !body) {
      return res.status(400).json({ error: 'Notice title and body are required.' });
    }
    const announcement = await getStore().addAnnouncement({ title, tag, body });
    res.status(201).json({ announcement });
  })
);

router.delete(
  '/announcements/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const out = await getStore().deleteAnnouncement(req.params.id);
    res.json(out);
  })
);

router.post(
  '/holidays',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { name, date, month, city, type, govtClause, icon } = req.body;
    if (!name || !date) {
      return res.status(400).json({ error: 'Holiday name and date are required.' });
    }
    const holiday = await getStore().addHoliday({ name, date, month, city, type, govtClause, icon });
    res.status(201).json({ holiday });
  })
);

router.delete(
  '/holidays/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const out = await getStore().deleteHoliday(req.params.id);
    res.json(out);
  })
);

router.post(
  '/policies',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { title, category, iconKey, isNew, summary, pdfName, points } = req.body;
    if (!title || !summary) {
      return res.status(400).json({ error: 'Policy title and summary are required.' });
    }
    const policy = await getStore().addPolicy({ title, category, iconKey, isNew, summary, pdfName, points });
    res.status(201).json({ policy });
  })
);

router.put(
  '/policies/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const policy = await getStore().updatePolicy(req.params.id, req.body);
    res.json({ policy });
  })
);

router.post(
  '/policies/:id/pdf',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const policy = await getStore().uploadPolicyPdf(req.params.id, req.body.pdfName || 'Policy_Document.pdf');
    if (!policy) return res.status(404).json({ error: 'Policy not found.' });
    res.json({ policy });
  })
);

router.post(
  '/policies/:id/acknowledge',
  asyncHandler(async (req, res) => {
    const employeeId = req.body.employeeId || req.user.employeeId || 'EMP1001';
    const policy = await getStore().acknowledgePolicy(req.params.id, employeeId);
    res.json({ policy });
  })
);

router.delete(
  '/policies/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const out = await getStore().deletePolicy(req.params.id);
    res.json(out);
  })
);

router.post(
  '/notifications/read-all',
  asyncHandler(async (_req, res) => {
    const notifications = await getStore().markAllNotificationsRead();
    res.json({ notifications });
  })
);

router.put(
  '/settings/:key',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const value = await getStore().saveSetting(req.params.key, req.body.value ?? req.body);
    res.json({ key: req.params.key, value });
  })
);

router.post(
  '/settings/attendance/command',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const current = (await getStore().getSetting('attendanceConfig')) || DEFAULT_ATTENDANCE_CONFIG;
    const nextConfig = applyAttendanceRuleCommand(current, req.body.command || '');
    await getStore().saveSetting('attendanceConfig', nextConfig);
    res.json({ attendanceConfig: nextConfig });
  })
);

router.get(
  '/db/status',
  asyncHandler(async (_req, res) => {
    const dbStatus = await getStore().getDbStatus();
    res.json({ dbStatus });
  })
);

router.post(
  '/admin/reset',
  requireAdmin,
  asyncHandler(async (req, res) => {
    await getStore().resetAndReseed();
    const bootstrap = await getStore().getBootstrap(req.user);
    res.json(bootstrap);
  })
);

router.post(
  '/db/reset',
  requireAdmin,
  asyncHandler(async (req, res) => {
    await getStore().resetAndReseed();
    const bootstrap = await getStore().getBootstrap(req.user);
    res.json(bootstrap);
  })
);

export default router;
