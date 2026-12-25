import { Router } from 'express';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { getStore } from '../db/pool.js';
import { startLoginAttempt } from '../middleware/loginLimiter.js';
import { requireSuperAdmin } from '../middleware/requireAuth.js';
import { verifyAuthToken } from '../utils/auth.js';
import { asyncHandler } from './routeHelpers.js';

const router = Router();

router.use(requireSuperAdmin);

router.post(
  '/unlock',
  asyncHandler(async (req, res) => {
    const succeeded = startLoginAttempt(req, req.user.email);
    const key = await getStore().unlockDatabase(req.user.id, String(req.body.password || ''));
    succeeded();
    await getStore().logUnlock(req.user);
    res.json({ key });
  })
);

// Everything below also needs the key from /unlock, so a stolen session alone cannot open the database.
router.use(
  asyncHandler(async (req, res, next) => {
    const key = verifyAuthToken(req.get('x-database-key'), 'database');
    const owner = key?.sub === req.user.id && (await getStore().getSessionUser(key.sub, key.sv));
    if (!owner) {
      return res.status(403).json({ error: 'Please enter your password to open the database.', code: 'DATABASE_LOCKED' });
    }
    return next();
  })
);

router.get(
  '/tables',
  asyncHandler(async (_req, res) => {
    const [tables, status] = await Promise.all([getStore().listTables(), getStore().getDbStatus()]);
    res.json({ tables, provider: status.provider, version: status.version });
  })
);

router.get(
  '/tables/:table/rows',
  asyncHandler(async (req, res) => {
    const text = (name) => (typeof req.query[name] === 'string' ? req.query[name].trim() : '');
    const whole = (name, fallback, max) => Math.min(Math.max(Number.parseInt(req.query[name], 10) || fallback, 1), max);
    res.json(
      await getStore().readTable(req.params.table, {
        page: whole('page', 1, 1e7),
        pageSize: whole('pageSize', 50, 200),
        search: text('search').slice(0, 200),
        column: text('column'),
        sort: text('sort'),
        descending: text('direction') === 'desc',
      })
    );
  })
);

router.post(
  '/tables/:table/rows',
  asyncHandler(async (req, res) => {
    res.status(201).json({ row: await getStore().insertRow(req.user, req.params.table, req.body.values) });
  })
);

router.patch(
  '/tables/:table/rows',
  asyncHandler(async (req, res) => {
    res.json({ row: await getStore().updateRow(req.user, req.params.table, req.body.key, req.body.values) });
  })
);

router.delete(
  '/tables/:table/rows',
  asyncHandler(async (req, res) => {
    res.json(await getStore().deleteRow(req.user, req.params.table, req.body.key));
  })
);

router.post(
  '/query',
  asyncHandler(async (req, res) => {
    res.json(await getStore().runQuery(req.user, req.body.sql));
  })
);

async function send(res, type, content) {
  res.type(type);
  try {
    await pipeline(Readable.from(content), res);
  } catch (err) {
    // The download has started, so it can only be cut off. The browser then reports it as failed.
    console.error('[HRMS DB] Download stopped:', err.message);
    res.destroy();
  }
}

router.get(
  '/tables/:table/export',
  asyncHandler(async (req, res) => send(res, 'text/csv', await getStore().exportCsv(req.user, req.params.table)))
);

router.get(
  '/export',
  asyncHandler(async (req, res) => send(res, 'application/json', await getStore().exportAll(req.user)))
);

export default router;
