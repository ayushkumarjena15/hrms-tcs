import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { ensureReady } from './routeHelpers.js';
import authRoutes from './authRoutes.js';
import workforceRoutes from './workforceRoutes.js';
import requestsRoutes from './requestsRoutes.js';
import governanceRoutes from './governanceRoutes.js';

const router = Router();

router.use(ensureReady);
router.use(authRoutes);

router.use(requireAuth);
router.use(workforceRoutes);
router.use(requestsRoutes);
router.use(governanceRoutes);

export default router;
