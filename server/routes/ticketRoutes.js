import { Router } from 'express';
import { getStore } from '../db/pool.js';
import { requireSuperAdmin } from '../middleware/requireAuth.js';
import { httpError } from '../utils/httpError.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

function readTicketId(req) {
  if (!/^\d{1,9}$/.test(req.params.id)) throw httpError(404, 'Ticket not found.');
  return Number(req.params.id);
}

router.get(
  '/tickets',
  asyncHandler(async (req, res) => {
    res.json({ tickets: await getStore().listTickets(req.user) });
  })
);

router.post(
  '/tickets',
  asyncHandler(async (req, res) => {
    res.status(201).json({ ticket: await getStore().raiseTicket(req.user, req.body) });
  })
);

router.get(
  '/tickets/:id/screenshot',
  asyncHandler(async (req, res) => {
    res.json({ screenshot: await getStore().getTicketScreenshot(req.user, readTicketId(req)) });
  })
);

router.patch(
  '/tickets/:id',
  requireSuperAdmin,
  asyncHandler(async (req, res) => {
    res.json({ ticket: await getStore().updateTicket(readTicketId(req), req.body) });
  })
);

export default router;
