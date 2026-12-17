import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAdmin, requireApprover } from '../middleware/requireAuth.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

router.get(
  '/bootstrap',
  asyncHandler(async (req, res) => {
    const bootstrap = await getStore().getBootstrap(req.user);
    res.json(bootstrap);
  })
);

router.post(
  '/employees',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { name, designation, department, location, city, employmentType, reportingManagerId, email, salaryMonthly } = req.body;
    if (!name || !designation || !department || !email) {
      return res.status(400).json({ error: 'Name, designation, department, and email are required.' });
    }
    const employee = await getStore().addEmployee({
      name,
      designation,
      department,
      location,
      city,
      employmentType,
      reportingManagerId,
      email,
      salaryMonthly,
    });
    res.status(201).json({ employee });
  })
);

router.put(
  '/profile/:persona',
  asyncHandler(async (req, res) => {
    const persona = req.params.persona;
    const { employeeId, profileData, data } = req.body;
    const saved = await getStore().saveProfile(persona, employeeId || req.user.employeeId, profileData || data || req.body);
    res.json({ profile: saved });
  })
);

router.post(
  '/attendance/punch',
  asyncHandler(async (req, res) => {
    const employeeId = req.body.employeeId || req.user.employeeId || 'EMP1001';
    const location = req.body.location || 'Gurugram Office';
    const result = await getStore().punchAttendance({ employeeId, location });
    res.json(result);
  })
);

router.post(
  '/attendance/regularizations',
  asyncHandler(async (req, res) => {
    const { employeeId, mode, modeLabel, dates, summary, session, reason } = req.body;
    if (!mode || !reason) {
      return res.status(400).json({ error: 'Regularization mode and reason are required.' });
    }
    const regularization = await getStore().submitRegularization({
      employeeId: employeeId || req.user.employeeId || 'EMP1001',
      mode,
      modeLabel: modeLabel || mode,
      dates: Array.isArray(dates) ? dates : [],
      summary: summary || '',
      session: session || 'Full Day (10:00 AM - 06:00 PM)',
      reason,
    });
    res.status(201).json({ regularization });
  })
);

router.patch(
  '/attendance/regularizations/:id/status',
  requireApprover,
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    const regularization = await getStore().updateRegularizationStatus(req.params.id, status || 'Approved');
    if (!regularization) return res.status(404).json({ error: 'Regularization record not found.' });
    res.json({ regularization });
  })
);

router.delete(
  '/attendance/regularizations/:id',
  asyncHandler(async (req, res) => {
    const result = await getStore().deleteRegularization(req.params.id);
    res.json(result);
  })
);

router.post(
  '/onboarding',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!req.body.employeeName || !req.body.email) {
      return res.status(400).json({ error: 'Candidate name and email are required.' });
    }
    const record = await getStore().createOnboardingRecord(req.body);
    res.status(201).json({ record });
  })
);

router.patch(
  '/onboarding/:id',
  asyncHandler(async (req, res) => {
    const record = await getStore().updateOnboardingRecord(req.params.id, req.body);
    res.json({ record });
  })
);

router.delete(
  '/onboarding/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const out = await getStore().deleteOnboardingRecord(req.params.id);
    res.json(out);
  })
);

export default router;
