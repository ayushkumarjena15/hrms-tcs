import { Router } from 'express';
import { DEMO_MODE } from '../config.js';
import { getStore } from '../db/pool.js';
import { applyAttendanceRuleCommand } from '../db/repositories/governanceRepo.js';
import { DEFAULT_ATTENDANCE_CONFIG, policyFor } from '../db/repositories/seedRepo.js';
import { requireAdmin, requireSuperAdmin } from '../middleware/requireAuth.js';
import { asyncHandler, resolveCompanyScope } from './routeHelpers.js';

const router = Router();

function readSafeNoticeImage(imageUrl) {
  if (!imageUrl) return '';
  const clean = String(imageUrl).trim();
  if (clean.length > 750000) {
    const err = new Error('Uploaded notice image is too large (max ~500 KB).');
    err.status = 400;
    throw err;
  }
  if (
    /^\/notices\/[A-Za-z0-9._-]+$/.test(clean) ||
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(clean)
  ) {
    return clean;
  }
  const err = new Error('Unsupported notice image format. Use PNG, JPG, WebP, or GIF.');
  err.status = 400;
  throw err;
}

router.post(
  '/announcements',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { title, tag, body, imageUrl } = req.body;
    if (!title || !body) {
      return res.status(400).json({ error: 'Notice title and body are required.' });
    }
    const safeImage = readSafeNoticeImage(imageUrl);
    const announcement = await getStore().addAnnouncement({
      companyId: activeCompanyId,
      title,
      tag,
      body,
      imageUrl: safeImage,
    });
    res.status(201).json({ announcement });
  })
);

router.delete(
  '/announcements/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('announcements', req.params.id, req.user, activeCompanyId);
    const out = await getStore().deleteAnnouncement(req.params.id);
    res.json(out);
  })
);

router.post(
  '/holidays',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { name, date, month, city, type, govtClause, icon } = req.body;
    if (!name || !date) {
      return res.status(400).json({ error: 'Holiday name and date are required.' });
    }
    const holiday = await getStore().addHoliday({ companyId: activeCompanyId, name, date, month, city, type, govtClause, icon });
    res.status(201).json({ holiday });
  })
);

router.delete(
  '/holidays/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('holidays', req.params.id, req.user, activeCompanyId);
    const out = await getStore().deleteHoliday(req.params.id);
    res.json(out);
  })
);

router.post(
  '/policies',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { title, category, iconKey, isNew, summary, pdfName, points } = req.body;
    if (!title || !summary) {
      return res.status(400).json({ error: 'Policy title and summary are required.' });
    }
    const policy = await getStore().addPolicy({ companyId: activeCompanyId, title, category, iconKey, isNew, summary, pdfName, points });
    res.status(201).json({ policy });
  })
);

router.put(
  '/policies/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('policies', req.params.id, req.user, activeCompanyId);
    const policy = await getStore().updatePolicy(req.params.id, req.body);
    res.json({ policy });
  })
);

router.post(
  '/policies/:id/pdf',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('policies', req.params.id, req.user, activeCompanyId);
    const policy = await getStore().uploadPolicyPdf(req.params.id, req.body.pdfName || 'Policy_Document.pdf');
    if (!policy) return res.status(404).json({ error: 'Policy not found.' });
    res.json({ policy });
  })
);

router.post(
  '/policies/:id/acknowledge',
  asyncHandler(async (req, res) => {
    if (req.body?.confirmed !== true) {
      return res.status(400).json({ error: 'Please read the policy and tick the reading verification box first.' });
    }
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('policies', req.params.id, req.user, activeCompanyId);
    const policy = await getStore().acknowledgePolicy(req.params.id, req.user.employeeId);
    res.json({ policy: policyFor(req.user, policy) });
  })
);

router.delete(
  '/policies/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('policies', req.params.id, req.user, activeCompanyId);
    const out = await getStore().deletePolicy(req.params.id);
    res.json(out);
  })
);

router.post(
  '/notifications/read-all',
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const notifications = await getStore().markAllNotificationsRead(activeCompanyId);
    res.json({ notifications });
  })
);

const EDITABLE_SETTINGS = new Set(['attendanceConfig', 'leaveApprovalStages']);

router.put(
  '/settings/:key',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!EDITABLE_SETTINGS.has(req.params.key)) return res.status(404).json({ error: 'Setting not found.' });
    const { activeCompanyId } = await resolveCompanyScope(req);
    const value = await getStore().saveSetting(req.params.key, req.body.value ?? req.body, activeCompanyId);
    res.json({ key: req.params.key, value });
  })
);

router.post(
  '/settings/attendance/command',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const current = (await getStore().getSetting('attendanceConfig', activeCompanyId)) || DEFAULT_ATTENDANCE_CONFIG;
    const nextConfig = applyAttendanceRuleCommand(current, req.body.command || '');
    await getStore().saveSetting('attendanceConfig', nextConfig, activeCompanyId);
    res.json({ attendanceConfig: nextConfig });
  })
);

// Wipes everything and reloads the sample data. Does not exist on a live site.
if (DEMO_MODE) {
  router.post(
    '/admin/reset',
    requireSuperAdmin,
    asyncHandler(async (req, res) => {
      await getStore().resetAndReseed();
      res.json(await getStore().getBootstrap(req.user));
    })
  );
}

export default router;
