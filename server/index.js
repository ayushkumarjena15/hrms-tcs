import express from 'express';
import cors from 'cors';
import { CORS_ORIGINS, DEMO_MODE, TRUST_PROXY, assertSafeConfig } from './config.js';
import hrmsRoutes from './routes/index.js';
import { ensureDatabaseReady, getStore } from './db/pool.js';

try {
  assertSafeConfig();
} catch (err) {
  console.error(`[HRMS API] Not started: ${err.message}`);
  process.exit(1);
}

const app = express();
const PORT = Number(process.env.PORT || 5000);
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.disable('x-powered-by');
app.set('trust proxy', TRUST_PROXY);

app.use((_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Cache-Control': 'no-store',
  });
  next();
});
app.use(
  cors({
    origin: (origin, done) =>
      done(null, !origin || CORS_ORIGINS.includes(origin) || (DEMO_MODE && LOCAL_ORIGIN.test(origin))),
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.json({ service: 'Trusent HRMS Backend API' });
});

// On Vercel there is no start-up step: the first request of each instance prepares the database.
app.use('/api', (_req, _res, next) => {
  ensureDatabaseReady().then(() => next(), next);
});
app.use('/api', hrmsRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  // Details of unexpected errors go to the log only, never to the browser.
  if (status >= 500) console.error('[HRMS API Error]', err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong. Please try again.' : err.message });
});

async function start() {
  await ensureDatabaseReady();
  const status = await getStore().getDbStatus();
  console.log(`[HRMS DB] Connected to ${status.provider} (${status.host} · ${status.version})`);
  app.listen(PORT, () => {
    console.log(`[HRMS API] Listening on http://localhost:${PORT}${DEMO_MODE ? ' (demo mode)' : ''}`);
  });
}

// Vercel imports the app below and handles the port itself.
if (import.meta.main) {
  start().catch((err) => {
    console.error(`[HRMS API] Not started: ${err.message}`);
    process.exit(1);
  });
}

export default app;
