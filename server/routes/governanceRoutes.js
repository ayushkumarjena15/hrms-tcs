import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAdmin } from '../middleware/requireAuth.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

router.post(
  '/announcements',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { title, body } = req.body || {};
    if (!title || !body) {
      return res.status(400).json({ error: 'title and body are required.' });
    }
    const result = await getStore().postAnnouncement(req.body);
    res.status(201).json(result);
  })
);

router.post(
  '/policies',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { title, summary } = req.body || {};
    if (!title || !summary) {
      return res.status(400).json({ error: 'Policy title and summary are required.' });
    }
    const created = await getStore().createPolicy(req.body);
    res.status(201).json(created);
  })
);

router.put(
  '/policies/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const updated = await getStore().updatePolicy(req.params.id, req.body || {});
    if (!updated) return res.status(404).json({ error: 'Policy not found' });
    res.json(updated);
  })
);

router.delete(
  '/policies/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const result = await getStore().deletePolicy(req.params.id);
    res.json(result);
  })
);

router.post(
  '/policies/:id/acknowledge',
  asyncHandler(async (req, res) => {
    const result = await getStore().toggleAcknowledgePolicy(
      req.params.id,
      req.body?.employeeId || 'EMP1001'
    );
    if (!result) return res.status(404).json({ error: 'Policy not found' });
    res.json(result);
  })
);

router.post(
  '/policies/:id/pdf',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { pdfName } = req.body || {};
    if (!pdfName) return res.status(400).json({ error: 'pdfName is required' });
    const updated = await getStore().uploadPolicyPdf(req.params.id, pdfName);
    if (!updated) return res.status(404).json({ error: 'Policy not found' });
    res.json(updated);
  })
);

router.patch(
  '/notifications/mark-all-read',
  asyncHandler(async (_req, res) => {
    const result = await getStore().markAllNotificationsRead();
    res.json(result);
  })
);

router.patch(
  '/settings/:key',
  asyncHandler(async (req, res) => {
    const { key } = req.params;
    const allowedKeys = ['payrollReleased', 'wishedIds', 'taxRegime', 'notificationPrefs'];
    if (!allowedKeys.includes(key)) {
      return res.status(400).json({ error: 'Unsupported settings key' });
    }
    if (key === 'payrollReleased' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'HR Admin privileges required to release payroll.' });
    }
    const result = await getStore().saveSetting(key, req.body || {});
    res.json(result);
  })
);

export default router;
