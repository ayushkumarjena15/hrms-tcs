import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { ADMIN_ROLES, requireAdmin } from '../middleware/requireAuth.js';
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

router.get(
  PATH,
  parseTaxYear,
  requireSelfOrAdmin,
  asyncHandler(async (req, res) => {
    res.json(await getStore().getPayroll(req.params.employeeId, req.taxYear));
  })
);

router.put(
  `${PATH}/declaration`,
  parseTaxYear,
  requireSelfOrAdmin,
  asyncHandler(async (req, res) => {
    res.json(await getStore().savePayrollDeclaration(req.params.employeeId, req.taxYear, req.body));
  })
);

router.put(
  `${PATH}/salary`,
  parseTaxYear,
  requireAdmin,
  requireSelfOrAdmin,
  asyncHandler(async (req, res) => {
    res.json(await getStore().savePayrollSalary(req.params.employeeId, req.taxYear, req.body));
  })
);

export default router;
