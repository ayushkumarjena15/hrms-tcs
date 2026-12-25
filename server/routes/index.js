import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { ensureReady } from './routeHelpers.js';
import authRoutes from './authRoutes.js';
import companyRoutes from './companyRoutes.js';
import workforceRoutes from './workforceRoutes.js';
import payrollRoutes from './payrollRoutes.js';
import requestsRoutes from './requestsRoutes.js';
import ticketRoutes from './ticketRoutes.js';
import governanceRoutes from './governanceRoutes.js';
import databaseRoutes from './databaseRoutes.js';

const router = Router();

router.use(ensureReady);
router.use(authRoutes);

router.use(requireAuth);
router.use(companyRoutes);
router.use(workforceRoutes);
router.use(payrollRoutes);
router.use(requestsRoutes);
router.use(ticketRoutes);
router.use(governanceRoutes);
router.use('/database', databaseRoutes);

export default router;
