import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireAdmin, requireSuperAdmin } from '../middleware/requireAuth.js';
import { httpError } from '../utils/httpError.js';
import { asyncHandler, resolveCompanyScope } from './routeHelpers.js';

const router = Router();

router.get(
  '/companies',
  asyncHandler(async (req, res) => {
    const { activeCompanyId } = await resolveCompanyScope(req);
    const companies = await getStore().listCompaniesWithStats(req.user);
    res.json({ companies, activeCompanyId });
  })
);

router.post(
  '/companies',
  requireSuperAdmin,
  asyncHandler(async (req, res) => {
    const company = await getStore().createCompany(req.body);
    res.status(201).json({ company });
  })
);

router.patch(
  '/companies/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const isSuper = req.user.role === 'super_admin';
    if (!isSuper && id !== (req.user.companyId || 'cmp-trusent')) {
      throw httpError(403, 'You can only edit the company you belong to.');
    }
    const patch = { ...req.body };
    if (!isSuper) delete patch.isActive;
    const company = await getStore().updateCompany(id, patch);
    res.json({ company });
  })
);

export default router;
