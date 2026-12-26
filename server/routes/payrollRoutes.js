import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { ADMIN_ROLES, requireAdmin } from '../middleware/requireAuth.js';
import { httpError } from '../utils/httpError.js';
import { asyncHandler, resolveCompanyScope } from './routeHelpers.js';

const router = Router();

function parseTaxYear(req, res, next) {
  const taxYear = Number(req.params.taxYear);
  if (!Number.isInteger(taxYear) || taxYear < 2025 || taxYear > 2100) {
    return res.status(400).json({ error: 'Tax year is not valid.' });
  }
  req.taxYear = taxYear;
  next();
}

/** Payroll is private: only the employee and same-company HR/Super Admin may open it. */
async function requireSelfOrAdmin(req, res, next) {
  try {
    const { activeCompanyId } = await resolveCompanyScope(req);
    if (req.user.employeeId === req.params.employeeId) {
      return next();
    }
    if (!ADMIN_ROLES.has(req.user.role)) {
      return res.status(403).json({ error: 'You can only open your own payroll.' });
    }
    await getStore().assertCompanyRecordAccess('employees', req.params.employeeId, req.user, activeCompanyId);
    return next();
  } catch (err) {
    return next(err);
  }
}

const PATH = '/payroll/:employeeId/:taxYear';

/** The payroll record together with its proofs. */
async function sendPayroll(res, record) {
  const files = await getStore().listPayrollProofs(record.employee.id, record.taxYear);
  res.json({
    ...record,
    proofs: files.filter((f) => f.claim !== 'certificate'),
    certificate: files.find((f) => f.claim === 'certificate') || null,
  });
}

const reload = async (req, res) => sendPayroll(res, await getStore().getPayroll(req.params.employeeId, req.taxYear));

router.get(
  PATH,
  parseTaxYear,
  requireSelfOrAdmin,
  asyncHandler(async (req, res) => {
    await reload(req, res);
  })
);

router.put(
  `${PATH}/declaration`,
  parseTaxYear,
  requireSelfOrAdmin,
  asyncHandler(async (req, res) => {
    await sendPayroll(res, await getStore().savePayrollDeclaration(req.user, req.params.employeeId, req.taxYear, req.body));
  })
);

router.put(
  `${PATH}/salary`,
  parseTaxYear,
  requireAdmin,
  requireSelfOrAdmin,
  asyncHandler(async (req, res) => {
    await sendPayroll(res, await getStore().savePayrollSalary(req.params.employeeId, req.taxYear, req.body));
  })
);

router.get(
  `${PATH}/files/:claim`,
  parseTaxYear,
  requireSelfOrAdmin,
  asyncHandler(async (req, res) => {
    res.json(await getStore().getPayrollFile(req.params.employeeId, req.taxYear, req.params.claim));
  })
);

router.put(
  `${PATH}/proofs/:claim`,
  parseTaxYear,
  asyncHandler(async (req, res) => {
    if (req.user.employeeId !== req.params.employeeId) throw httpError(403, 'Employees add their own proofs.');
    await getStore().savePayrollProof(req.params.employeeId, req.taxYear, req.params.claim, req.body);
    await reload(req, res);
  })
);

async function requirePayrollApprover(req, _res, next) {
  try {
    const { activeCompanyId } = await resolveCompanyScope(req);
    await getStore().assertCanDecideOnPayroll(req.user, req.params.employeeId, activeCompanyId);
    next();
  } catch (err) {
    next(err);
  }
}

router.patch(
  `${PATH}/proofs/:claim`,
  parseTaxYear,
  requirePayrollApprover,
  asyncHandler(async (req, res) => {
    await getStore().decidePayrollProof(req.user, req.params.employeeId, req.taxYear, req.params.claim, req.body);
    await reload(req, res);
  })
);

router.put(
  `${PATH}/certificate`,
  parseTaxYear,
  requireAdmin,
  requireSelfOrAdmin,
  asyncHandler(async (req, res) => {
    await getStore().savePayrollCertificate(req.user, req.params.employeeId, req.taxYear, req.body);
    await reload(req, res);
  })
);

router.get(
  '/payroll-report/:taxYear',
  parseTaxYear,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    res.json(await getStore().getPayrollReport(activeCompanyId, req.taxYear, String(req.query.after || '')));
  })
);

export default router;
