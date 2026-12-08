import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAdmin } from '../middleware/requireAuth.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

router.post(
  '/leaves',
  asyncHandler(async (req, res) => {
    const { type, from, to, days, reason } = req.body || {};
    if (!type || !from || !to || !days || !reason) {
      return res.status(400).json({ error: 'All leave fields are required.' });
    }
    const created = await getStore().applyLeave(req.body);
    res.status(201).json(created);
  })
);

router.patch(
  '/leaves/:id/status',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid leave status.' });
    }
    const result = await getStore().updateLeaveStatus(req.params.id, status);
    if (!result) return res.status(404).json({ error: 'Leave request not found' });
    res.json(result);
  })
);

router.post(
  '/hr-requests',
  asyncHandler(async (req, res) => {
    const { category, subject } = req.body || {};
    if (!category || !subject) {
      return res.status(400).json({ error: 'category and subject are required.' });
    }
    const created = await getStore().raiseHrRequest(req.body);
    res.status(201).json(created);
  })
);

router.patch(
  '/hr-requests/:id/resolve',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const updated = await getStore().resolveHrRequest(req.params.id);
    if (!updated) return res.status(404).json({ error: 'HR Request not found' });
    res.json(updated);
  })
);

router.post(
  '/reimbursements',
  asyncHandler(async (req, res) => {
    const { title, amount, category } = req.body || {};
    if (!title || !amount || !category) {
      return res.status(400).json({ error: 'title, amount, and category are required.' });
    }
    const created = await getStore().addReimbursement(req.body);
    res.status(201).json(created);
  })
);

router.patch(
  '/reimbursements/:id/status',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const updated = await getStore().updateReimbursementStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: 'Reimbursement not found' });
    res.json(updated);
  })
);

export default router;
