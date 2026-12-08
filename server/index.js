import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import hrmsRoutes from './routes/index.js';
import { ensureDatabaseReady, getStore } from './db/pool.js';

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/', (_req, res) => {
  res.json({
    service: 'Trusent HRMS Backend API',
    health: '/api/health',
    bootstrap: '/api/bootstrap',
  });
});

app.use('/api', hrmsRoutes);

app.use((err, _req, res, _next) => {
  console.error('[HRMS API Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

app.listen(PORT, async () => {
  console.log(`[HRMS API] Listening on http://localhost:${PORT}`);
  try {
    await ensureDatabaseReady();
    const status = await getStore().getDbStatus();
    console.log(`[HRMS DB] Connected to ${status.provider} (${status.host} · ${status.version})`);
  } catch (err) {
    console.error(`[HRMS DB] Initialization error: ${err.message}`);
  }
});
