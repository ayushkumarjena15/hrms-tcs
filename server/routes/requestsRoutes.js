import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAdmin, requireApprover } from '../middleware/requireAuth.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

router.post(
  '/leaves',
  asyncHandler(async (req, res) => {
    const { employee, type, from, to, days, reason, approverChain } = req.body;
    if (!type || !from || !to || !reason) {
      return res.status(400).json({ error: 'Leave type, date range, and reason are required.' });
    }
    const leaveRequest = await getStore().applyLeave({
      employee: employee || req.user.name,
      type,
      from,
      to,
      days: Number(days || 1),
      reason,
      approverChain,
    });
    res.status(201).json({ leaveRequest });
  })
);

router.post(
  '/leaves/proxy',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { reporteeName, type, from, to, days, reason } = req.body;
    if (!reporteeName || !from || !to) {
      return res.status(400).json({ error: 'Reportee name and dates are required for proxy leave.' });
    }
    const result = await getStore().applyProxyLeave({
      adminName: req.user.name,
      reporteeName,
      type: type || 'Earned Leave',
      from,
      to,
      days: Number(days || 1),
      reason: reason || 'Year-end unused leave proxy regularization by Admin',
    });
    res.status(201).json(result);
  })
);

router.patch(
  '/leaves/:id/status',
  requireApprover,
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['Approved', 'Rejected', 'Pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid leave decision status.' });
    }
    const result = await getStore().updateLeaveStatus(req.params.id, status);
    res.json(result);
  })
);

router.delete(
  '/leaves/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const out = await getStore().deleteLeaveRequest(req.params.id);
    res.json(out);
  })
);

router.post(
  '/leave-rules',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!req.body.leaveType) {
      return res.status(400).json({ error: 'Leave category/type name is required.' });
    }
    const rule = await getStore().createLeaveRule(req.body);
    res.status(201).json({ rule });
  })
);

router.put(
  '/leave-rules/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const rule = await getStore().updateLeaveRule(req.params.id, req.body);
    res.json({ rule });
  })
);

router.delete(
  '/leave-rules/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const out = await getStore().deleteLeaveRule(req.params.id);
    res.json(out);
  })
);

router.post(
  '/leave-balances/:id/auto-lapse',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const balance = await getStore().runAutoLapse(req.params.id, Number(req.body.maxAccumulation || 30));
    res.json({ balance });
  })
);

router.post(
  '/hr-requests',
  asyncHandler(async (req, res) => {
    const { category, subject, details, priority } = req.body;
    if (!category || !subject) {
      return res.status(400).json({ error: 'Category and subject are required.' });
    }
    const hrRequest = await getStore().raiseHrRequest({ category, subject, details, priority });
    res.status(201).json({ hrRequest });
  })
);

router.patch(
  '/hr-requests/:id/resolve',
  requireApprover,
  asyncHandler(async (req, res) => {
    const hrRequest = await getStore().resolveHrRequest(req.params.id, req.body.status || 'Resolved');
    if (!hrRequest) return res.status(404).json({ error: 'HR request not found.' });
    res.json({ hrRequest });
  })
);

router.post(
  '/reimbursements',
  asyncHandler(async (req, res) => {
    const { title, category, purpose, travelCity, travelDates, amount, date } = req.body;
    if (!title || !amount) {
      return res.status(400).json({ error: 'Claim title and amount are required.' });
    }
    const reimbursement = await getStore().addReimbursement({
      title,
      category,
      purpose,
      travelCity,
      travelDates,
      amount: Number(amount),
      date,
    });
    res.status(201).json({ reimbursement });
  })
);

router.patch(
  '/reimbursements/:id/status',
  requireApprover,
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    const reimbursement = await getStore().updateReimbursementStatus(req.params.id, status || 'Approved');
    if (!reimbursement) return res.status(404).json({ error: 'Reimbursement claim not found.' });
    res.json({ reimbursement });
  })
);

router.post(
  '/offboarding',
  asyncHandler(async (req, res) => {
    const { employeeId, employeeName, resignationDate, lastWorkingDay, noticeDays, reason, handoverNotes } = req.body;
    if (!lastWorkingDay || !reason) {
      return res.status(400).json({ error: 'Proposed last working day and resignation reason are required.' });
    }
    const request = await getStore().createOffboardingRequest({
      employeeId: employeeId || req.user.employeeId,
      employeeName: employeeName || req.user.name,
      resignationDate,
      lastWorkingDay,
      noticeDays,
      reason,
      handoverNotes,
    });
    res.status(201).json({ request });
  })
);

router.patch(
  '/offboarding/:id/approve',
  requireApprover,
  asyncHandler(async (req, res) => {
    const { level, decision, note } = req.body;
    if (!level || !['Approved', 'Rejected'].includes(decision)) {
      return res.status(400).json({ error: 'Approval level and decision (Approved/Rejected) are required.' });
    }
    const request = await getStore().processOffboardingApproval(req.params.id, {
      level,
      decision,
      approverName: req.user.name,
      note,
      actorRole: req.user.role,
    });
    res.json({ request });
  })
);

router.patch(
  '/offboarding/:id/checklist/:itemId',
  asyncHandler(async (req, res) => {
    const request = await getStore().toggleOffboardingChecklist(req.params.id, req.params.itemId);
    res.json({ request });
  })
);

export default router;
