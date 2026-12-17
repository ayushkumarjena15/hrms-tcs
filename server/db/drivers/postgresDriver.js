import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, '../schema.sql');

let poolInstance = null;

export function getDatabaseUrl() {
  return (process.env.DATABASE_URL || '').trim();
}

export function isPostgresConfigured() {
  return Boolean(getDatabaseUrl());
}

function buildPoolConfig(rawUrl) {
  const parsed = new URL(rawUrl);
  const host = (parsed.hostname || '').toLowerCase();
  const isLocalHost = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  const sslParam = (parsed.searchParams.get('sslmode') || '').toLowerCase();
  const pgSslEnv = (process.env.PGSSL || '').toLowerCase();

  if (pgSslEnv !== 'strict' && parsed.searchParams.has('sslmode')) {
    parsed.searchParams.delete('sslmode');
  }

  const useSsl =
    pgSslEnv === 'true' ||
    (pgSslEnv !== 'false' && (!isLocalHost || sslParam === 'require' || host.includes('supabase')));

  return {
    connectionString: parsed.toString(),
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 8000,
  };
}

function getPool() {
  if (!poolInstance) {
    poolInstance = new Pool(buildPoolConfig(getDatabaseUrl()));
    poolInstance.on('error', (err) => {
      console.error('[HRMS DB] Unexpected PostgreSQL pool error:', err.message);
    });
  }
  return poolInstance;
}

function createRunner(client) {
  return {
    async all(sql, params = []) {
      const res = await client.query(sql, params);
      return res.rows;
    },
    async get(sql, params = []) {
      const res = await client.query(sql, params);
      return res.rows[0] || null;
    },
    async run(sql, params = []) {
      return client.query(sql, params);
    },
  };
}

export function createPostgresDriver() {
  return {
    kind: 'postgres',
    async initSchema() {
      const sql = await fs.readFile(SCHEMA_PATH, 'utf8');
      await getPool().query(sql);
      const migrations = [
        "ALTER TABLE employees ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT 'Gurugram'",
        "ALTER TABLE employees ADD COLUMN IF NOT EXISTS employment_type TEXT NOT NULL DEFAULT 'Full-Time Employee'",
        "ALTER TABLE employees ADD COLUMN IF NOT EXISTS reporting_manager_id TEXT DEFAULT 'EMP1006'",
        'ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS carry_forward NUMERIC NOT NULL DEFAULT 0',
        'ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS lapsed NUMERIC NOT NULL DEFAULT 0',
        "ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS approver_chain TEXT NOT NULL DEFAULT 'Reporting Manager → HR Admin'",
        'ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS is_proxy BOOLEAN NOT NULL DEFAULT FALSE',
        "ALTER TABLE hr_requests ADD COLUMN IF NOT EXISTS details TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS purpose TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS travel_city TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS travel_dates TEXT NOT NULL DEFAULT ''",
      ];
      for (const stmt of migrations) {
        await getPool().query(stmt);
      }
    },
    async getMeta() {
      const res = await getPool().query('SELECT version() AS version');
      const host = new URL(getDatabaseUrl()).hostname;
      return {
        provider: host.includes('supabase') ? 'Supabase PostgreSQL' : 'PostgreSQL',
        host,
        version: res.rows[0]?.version?.split(' ').slice(0, 2).join(' ') || 'PostgreSQL',
      };
    },
    async all(sql, params) {
      return createRunner(getPool()).all(sql, params);
    },
    async get(sql, params) {
      return createRunner(getPool()).get(sql, params);
    },
    async run(sql, params) {
      return createRunner(getPool()).run(sql, params);
    },
    async tx(fn) {
      const client = await getPool().connect();
      const runner = createRunner(client);
      try {
        await client.query('BEGIN');
        const result = await fn(runner);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async close() {
      if (poolInstance) {
        await poolInstance.end();
        poolInstance = null;
      }
    },
  };
}
