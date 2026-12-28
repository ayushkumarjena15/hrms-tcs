import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAdmin, requireApprover } from '../middleware/requireAuth.js';
import { asyncHandler, readDate, readDays, readDecision, resolveCompanyScope } from './routeHelpers.js';

const router = Router();

router.post(
  '/leaves',
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { type, from, to, days, reason } = req.body;
    if (!type || !from || !to || !reason) {
      return res.status(400).json({ error: 'Leave type, date range, and reason are required.' });
    }
    const leaveRequest = await getStore().applyLeave({
      companyId: activeCompanyId,
      employeeId: req.user.employeeId,
      employee: req.user.name,
      type,
      from,
      to,
      days: readDays(days),
      reason,
    });
    res.status(201).json({ leaveRequest });
  })
);

router.post(
  '/leaves/proxy',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    getStore().assertIsApprover(req.user); // Proxy leave is saved as already approved.
    const { employeeId, type, from, to, days, reason } = req.body;
    if (!employeeId || !from || !to) {
      return res.status(400).json({ error: 'Employee and dates are required for proxy leave.' });
    }
    const result = await getStore().applyProxyLeave({
      companyId: activeCompanyId,
      admin: req.user,
      employeeId,
      type: type || 'Casual Leave',
      from,
      to,
      days: readDays(days),
      reason: reason || 'Year-end unused leave proxy regularization by Admin',
    });
    res.status(201).json(result);
  })
);

router.patch(
  '/leaves/:id/status',
  requireApprover,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const status = readDecision(req);
    await getStore().assertCanDecideOn(req.user, 'leave', req.params.id, activeCompanyId);
    const result = await getStore().updateLeaveStatus(req.params.id, status, req.user);
    res.json(result);
  })
);

/** HR Admin corrects an employee's request. The number of days is worked out from the dates. */
router.put(
  '/leaves/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCanDecideOn(req.user, 'leave', req.params.id, activeCompanyId);
    const [type, reason] = [req.body.type, req.body.reason].map((v) => String(v || '').trim());
    const [from, to] = [req.body.from, req.body.to].map(readDate);
    if (!type || type.length > 100 || !reason) {
      return res.status(400).json({ error: 'Leave type, date range, and reason are required.' });
    }
    if (to < from) return res.status(400).json({ error: 'The last day cannot be before the first day.' });
    const days = readDays(Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1);
    res.json(await getStore().editLeave(req.params.id, { type, from, to, days, reason }, req.user));
  })
);

router.patch(
  '/leaves/:id/withdraw',
  asyncHandler(async (req, res) => {
    res.json({ leaveRequest: await getStore().withdrawLeave(req.params.id, req.user.employeeId) });
  })
);

router.delete(
  '/leaves/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('leave_requests', req.params.id, req.user, activeCompanyId);
    const out = await getStore().deleteLeaveRequest(req.params.id);
    res.json(out);
  })
);

router.post(
  '/leave-rules',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    if (!req.body.leaveType) {
      return res.status(400).json({ error: 'Leave category/type name is required.' });
    }
    const rule = await getStore().createLeaveRule(req.body, activeCompanyId);
    res.status(201).json({ rule });
  })
);

router.put(
  '/leave-rules/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('leave_rules', req.params.id, req.user, activeCompanyId);
    const rule = await getStore().updateLeaveRule(req.params.id, req.body);
    res.json({ rule });
  })
);

router.delete(
  '/leave-rules/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('leave_rules', req.params.id, req.user, activeCompanyId);
    const out = await getStore().deleteLeaveRule(req.params.id);
    res.json(out);
  })
);

router.post(
  '/leave-balances/:id/auto-lapse',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('leave_balances', req.params.id, req.user, activeCompanyId);
    const balance = await getStore().runAutoLapse(req.params.id, Number(req.body.maxAccumulation || 30));
    res.json({ balance });
  })
);

router.post(
  '/hr-requests',
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { category, subject, details, priority } = req.body;
    if (!category || !subject) {
      return res.status(400).json({ error: 'Category and subject are required.' });
    }
    const hrRequest = await getStore().raiseHrRequest({
      companyId: activeCompanyId,
      employeeId: req.user.employeeId,
      category,
      subject,
      details,
      priority,
      // A page opened before this rule still promises "HR only" and does not send this, so that promise is kept.
      sentTo: req.body.sentTo === 'manager' ? 'manager' : null,
    });
    res.status(201).json({ hrRequest });
  })
);

router.patch(
  '/hr-requests/:id/resolve',
  requireApprover,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCanDecideOn(req.user, 'hrRequest', req.params.id, activeCompanyId);
    const hrRequest = await getStore().resolveHrRequest(req.params.id, req.user);
    res.json({ hrRequest });
  })
);

router.post(
  '/reimbursements',
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { title, category, purpose, travelCity, travelDates, amount, date } = req.body;
    if (!title || !(Number(amount) > 0 && Number(amount) < 1e9)) {
      return res.status(400).json({ error: 'Claim title and a valid amount are required.' });
    }
    const reimbursement = await getStore().addReimbursement({
      companyId: activeCompanyId,
      employeeId: req.user.employeeId,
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
    const { activeCompanyId } = await resolveCompanyScope(req);
    const status = readDecision(req);
    await getStore().assertCanDecideOn(req.user, 'reimbursement', req.params.id, activeCompanyId);
    const reimbursement = await getStore().updateReimbursementStatus(req.params.id, status, req.user);
    res.json({ reimbursement });
  })
);

router.post(
  '/offboarding',
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { resignationDate, lastWorkingDay, noticeDays, reason, handoverNotes } = req.body;
    if (!lastWorkingDay || !reason) {
      return res.status(400).json({ error: 'Proposed last working day and resignation reason are required.' });
    }
    const request = await getStore().createOffboardingRequest({
      companyId: activeCompanyId,
      employeeId: req.user.employeeId,
      employeeName: req.user.name,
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
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { level, decision, note } = req.body;
    if (!level || !['Approved', 'Rejected'].includes(decision)) {
      return res.status(400).json({ error: 'Approval level and decision (Approved/Rejected) are required.' });
    }
    await getStore().assertCanDecideOn(req.user, 'offboarding', req.params.id, activeCompanyId);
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
  requireApprover,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    if (req.user.role === 'super_admin') {
      await getStore().assertCompanyRecordAccess('offboarding_requests', req.params.id, req.user, activeCompanyId);
    } else {
      await getStore().assertCanDecideOn(req.user, 'offboarding', req.params.id, activeCompanyId);
    }
    const request = await getStore().toggleOffboardingChecklist(req.params.id, req.params.itemId);
    res.json({ request });
  })
);

export default router;
