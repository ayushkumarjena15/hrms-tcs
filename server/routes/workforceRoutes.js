import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAdmin, requireApprover, requireStaff } from '../middleware/requireAuth.js';
import { isPicture } from '../utils/pictures.js';
import { asyncHandler, readDecision, readPlace, resolveCompanyScope } from './routeHelpers.js';

const MAX_PHOTO = 300000;

const router = Router();

router.get(
  '/bootstrap',
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const bootstrap = await getStore().getBootstrap(req.user, activeCompanyId);
    res.json(bootstrap);
  })
);

router.post(
  '/employees',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { name, designation, department, location, city, employmentType, reportingManagerId, email, salaryMonthly, joiningDate, role } = req.body;
    if (!name || !designation || !department || !email) {
      return res.status(400).json({ error: 'Name, designation, department, and email are required.' });
    }
    const created = await getStore().addEmployee(req.user, {
      companyId: activeCompanyId,
      role,
      name,
      designation,
      department,
      location,
      city,
      employmentType,
      reportingManagerId,
      email,
      salaryMonthly,
      joiningDate,
    });
    res.status(201).json(created);
  })
);

router.put(
  '/employees/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const updated = await getStore().updateEmployee(req.user, req.params.id, req.body, activeCompanyId);
    res.json(updated);
  })
);

router.delete(
  '/employees/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const out = await getStore().deleteEmployee(req.user, req.params.id, activeCompanyId);
    res.json(out);
  })
);

router.post(
  '/employees/:id/login',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    res.json(await getStore().issueLogin(req.user, req.params.id, activeCompanyId));
  })
);

router.patch(
  '/employees/:id/login',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (typeof req.body.isActive !== 'boolean') return res.status(400).json({ error: 'isActive is required.' });
    const { activeCompanyId } = await resolveCompanyScope(req);
    res.json({ user: await getStore().setLoginActive(req.user, req.params.id, req.body.isActive, activeCompanyId) });
  })
);

router.put(
  '/profile',
  asyncHandler(async (req, res) => {
    const { data } = req.body;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return res.status(400).json({ error: 'Profile details are required.' });
    }
    if (data.photo && !isPicture(data.photo, MAX_PHOTO)) {
      return res.status(400).json({ error: 'The photo must be a PNG, JPG or WebP picture and not too large.' });
    }
    res.json({ profile: await getStore().saveProfile(req.user.employeeId, data) });
  })
);

router.post(
  '/profile/contact/code',
  asyncHandler(async (req, res) => {
    res.json(await getStore().sendContactCode(req.user.employeeId, req.body));
  })
);

router.post(
  '/profile/contact/verify',
  asyncHandler(async (req, res) => {
    if (typeof req.body.code !== 'string') return res.status(400).json({ error: 'Please enter the code.' });
    res.json({ verifiedContact: await getStore().verifyContactCode(req.user.employeeId, req.body.code) });
  })
);

router.post(
  '/attendance/punch',
  requireStaff,
  asyncHandler(async (req, res) => {
    const { employeeId } = req.user;
    const place = readPlace(req.body);
    const action = req.body.action;
    const result = await getStore().punchAttendance({ employeeId, place, action });
    res.json(result);
  })
);

router.post(
  '/attendance/proxy',
  requireApprover,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { employeeId, action, punchDate, time, inTime, outTime, reason } = req.body;
    if (!employeeId) {
      return res.status(400).json({ error: 'Please choose an employee for proxy attendance.' });
    }
    const employee = await getStore().assertCanActForEmployee(req.user, employeeId, activeCompanyId);
    const hasCoords = [req.body?.latitude, req.body?.longitude, req.body?.accuracy].every(Number.isFinite);
    const result = await getStore().proxyPunchAttendance({
      employee,
      actor: req.user,
      companyId: employee.company_id || activeCompanyId,
      action,
      punchDate,
      time,
      inTime,
      outTime,
      reason,
      place: hasCoords ? readPlace(req.body) : {},
    });
    res.status(201).json(result);
  })
);

router.post(
  '/attendance/regularizations',
  requireStaff,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const { mode, modeLabel, dates, summary, session, reason, inTime, outTime } = req.body;
    if (!['single', 'multiple', 'interval'].includes(mode) || !String(reason || '').trim()) {
      return res.status(400).json({ error: 'Regularization mode and reason are required.' });
    }
    const regularization = await getStore().submitRegularization({
      companyId: activeCompanyId,
      employeeId: req.user.employeeId,
      mode,
      modeLabel: modeLabel || mode,
      dates,
      summary: summary || '',
      session,
      reason: String(reason).trim(),
      inTime,
      outTime,
    });
    res.status(201).json({ regularization });
  })
);

router.patch(
  '/attendance/regularizations/:id/status',
  requireApprover,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const status = readDecision(req);
    await getStore().assertCanDecideOn(req.user, 'regularization', req.params.id, activeCompanyId);
    const regularization = await getStore().updateRegularizationStatus(req.params.id, status, req.user);
    res.json({ regularization });
  })
);

router.delete(
  '/attendance/regularizations/:id',
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCanWithdraw(req.user, 'regularization', req.params.id, activeCompanyId);
    const result = await getStore().deleteRegularization(req.params.id);
    res.json(result);
  })
);

router.post(
  '/onboarding',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    if (!req.body.employeeName || !req.body.email) {
      return res.status(400).json({ error: 'Candidate name and email are required.' });
    }
    const record = await getStore().createOnboardingRecord(req.body, activeCompanyId);
    res.status(201).json({ record });
  })
);

router.patch(
  '/onboarding/:id',
  requireApprover,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCanOpenOnboarding(req.user, req.params.id, activeCompanyId);
    const record = await getStore().updateOnboardingRecord(req.params.id, req.body);
    res.json({ record });
  })
);

router.delete(
  '/onboarding/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCompanyRecordAccess('onboarding_records', req.params.id, req.user, activeCompanyId);
    const out = await getStore().deleteOnboardingRecord(req.params.id);
    res.json(out);
  })
);

export default router;
