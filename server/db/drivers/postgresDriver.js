import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';
import { ON_VERCEL } from '../../config.js';
import { INDEXES } from '../indexes.js';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, '../schema.sql');
const SUPABASE_CA_PATH = path.join(__dirname, '../../certs/supabase-ca.crt');

// Supabase offers every table in "public" on the internet to anyone with the project's publishable key,
// and its secret keys skip row level security.
// This app never uses that way in, so it is closed for all tables, now and later.
const CLOSE_SUPABASE_API = `
  DO $$
  DECLARE item RECORD;
  BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated')
      AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
      FOR item IN SELECT tablename FROM pg_tables WHERE schemaname = current_schema() AND tableowner = current_user LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', item.tablename);
        EXECUTE format('REVOKE ALL ON TABLE %I FROM anon, authenticated, service_role', item.tablename);
      END LOOP;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated, service_role;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated, service_role;
    END IF;
  END $$`;

let poolInstance = null;

export function getDatabaseUrl() {
  return (process.env.DATABASE_URL || '').trim();
}

export function isPostgresConfigured() {
  return Boolean(getDatabaseUrl());
}

function buildPoolConfig(rawUrl) {
  const parsed = new URL(rawUrl);
  const host = parsed.hostname.toLowerCase();
  const isLocalHost = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(host);
  // Any ssl option in the URL would silently replace the settings below.
  for (const key of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey', 'ssl']) parsed.searchParams.delete(key);

  // PGSSL=false is only for a database on the same private network.
  const useSsl = !isLocalHost && (process.env.PGSSL || '').toLowerCase() !== 'false';
  // A file path, or the certificate text itself where there is no file to point to (Vercel).
  const ca = (process.env.PGSSL_CA || '').trim() || (host.endsWith('.supabase.com') || host.endsWith('.supabase.co') ? SUPABASE_CA_PATH : '');

  return {
    connectionString: parsed.toString(),
    // The server certificate is always checked. Providers with their own CA need PGSSL_CA.
    ssl: useSsl ? { rejectUnauthorized: true, ...(ca && { ca: ca.startsWith('-----BEGIN') ? ca : fs.readFileSync(ca, 'utf8') }) } : false,
    max: Number(process.env.PG_POOL_MAX || (ON_VERCEL ? 5 : 20)),
    idleTimeoutMillis: ON_VERCEL ? 5000 : 30000,
    connectionTimeoutMillis: 8000,
    statement_timeout: 30000,
  };
}

function getPool() {
  if (!poolInstance) {
    poolInstance = new Pool(buildPoolConfig(getDatabaseUrl()));
    if (ON_VERCEL) attachDatabasePool(poolInstance);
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
      const sql = fs.readFileSync(SCHEMA_PATH, 'utf8');
      const migrations = [
        "ALTER TABLE employees ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT 'Gurugram'",
        "ALTER TABLE employees ADD COLUMN IF NOT EXISTS employment_type TEXT NOT NULL DEFAULT 'Full-Time Employee'",
        'ALTER TABLE employees ADD COLUMN IF NOT EXISTS reporting_manager_id TEXT',
        'ALTER TABLE employees ALTER COLUMN reporting_manager_id DROP DEFAULT',
        'ALTER TABLE employees ADD COLUMN IF NOT EXISTS joining_date TEXT',
        'ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS carry_forward NUMERIC NOT NULL DEFAULT 0',
        'ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS lapsed NUMERIC NOT NULL DEFAULT 0',
        "ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS approver_chain TEXT NOT NULL DEFAULT 'Reporting Manager → HR Admin'",
        'ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS is_proxy BOOLEAN NOT NULL DEFAULT FALSE',
        "ALTER TABLE hr_requests ADD COLUMN IF NOT EXISTS details TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS purpose TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS travel_city TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS travel_dates TEXT NOT NULL DEFAULT ''",
        'ALTER TABLE punch_state ADD COLUMN IF NOT EXISTS punch_date TEXT',
        'ALTER TABLE punch_logs ADD COLUMN IF NOT EXISTS punch_date TEXT',
        'ALTER TABLE punch_logs ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION',
        'ALTER TABLE punch_logs ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION',
        'ALTER TABLE punch_logs ADD COLUMN IF NOT EXISTS accuracy_m DOUBLE PRECISION',
        'ALTER TABLE punch_logs ADD COLUMN IF NOT EXISTS is_proxy BOOLEAN NOT NULL DEFAULT FALSE',
        'ALTER TABLE punch_logs ADD COLUMN IF NOT EXISTS proxy_by_id TEXT',
        'ALTER TABLE punch_logs ADD COLUMN IF NOT EXISTS proxy_by_name TEXT',
        'ALTER TABLE punch_logs ADD COLUMN IF NOT EXISTS proxy_note TEXT',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 1',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS tutorial_done BOOLEAN NOT NULL DEFAULT FALSE',
        'ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS employee_id TEXT',
        'ALTER TABLE hr_requests ADD COLUMN IF NOT EXISTS employee_id TEXT',
        'ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS employee_id TEXT',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS company_id TEXT',
        "ALTER TABLE employees ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE attendance_regularizations ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE leave_rules ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE holidays ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE hr_requests ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE onboarding_records ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE offboarding_requests ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE announcements ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        'ALTER TABLE announcements ADD COLUMN IF NOT EXISTS image_url TEXT',
        "ALTER TABLE policies ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE notifications ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        "ALTER TABLE app_settings ADD COLUMN IF NOT EXISTS company_id TEXT NOT NULL DEFAULT 'cmp-trusent'",
        'ALTER TABLE attendance_regularizations ADD COLUMN IF NOT EXISTS in_time TEXT',
        'ALTER TABLE attendance_regularizations ADD COLUMN IF NOT EXISTS out_time TEXT',
        'ALTER TABLE attendance_regularizations ADD COLUMN IF NOT EXISTS punched_in TEXT',
        'ALTER TABLE attendance_regularizations ADD COLUMN IF NOT EXISTS punched_out TEXT',
        'ALTER TABLE attendance_regularizations ADD COLUMN IF NOT EXISTS decided_by TEXT',
        'ALTER TABLE attendance_regularizations ADD COLUMN IF NOT EXISTS decided_role TEXT',
        'ALTER TABLE attendance_regularizations ADD COLUMN IF NOT EXISTS decided_at TEXT',
        'ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS decided_by TEXT',
        'ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS decided_role TEXT',
        'ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS decided_at TEXT',
        'ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS edited_by TEXT',
        'ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS edited_at TEXT',
        'ALTER TABLE hr_requests ADD COLUMN IF NOT EXISTS sent_to TEXT',
        'ALTER TABLE hr_requests ADD COLUMN IF NOT EXISTS decided_by TEXT',
        'ALTER TABLE hr_requests ADD COLUMN IF NOT EXISTS decided_role TEXT',
        'ALTER TABLE hr_requests ADD COLUMN IF NOT EXISTS decided_at TEXT',
        'ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS decided_by TEXT',
        'ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS decided_role TEXT',
        'ALTER TABLE reimbursements ADD COLUMN IF NOT EXISTS decided_at TEXT',
        ...INDEXES,
        CLOSE_SUPABASE_API,
      ];
      // Vercel starts many instances. Only the first one after an update changes the tables, and the others wait for it.
      const version = crypto.createHash('sha256').update([sql, ...migrations].join('\n')).digest('hex');
      const isCurrent = async (runner) =>
        (await runner.query("SELECT obj_description(to_regclass('users'), 'pg_class') AS version")).rows[0].version === version;
      if (await isCurrent(getPool())) return;
      const client = await getPool().connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(7203145)');
        if (!(await isCurrent(client))) {
          await client.query(sql);
          for (const stmt of migrations) await client.query(stmt);
          await client.query(`COMMENT ON TABLE users IS '${version}'`);
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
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
    async describeColumns() {
      const res = await getPool().query(
        `SELECT c.relname AS "table", a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type,
                a.attnotnull AS required, a.atthasdef AS "hasDefault",
                COALESCE(array_position(i.indkey::int2[], a.attnum), -1) AS "keyPosition"
         FROM pg_class c
         JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
         LEFT JOIN pg_index i ON i.indrelid = c.oid AND i.indisprimary
         WHERE c.relnamespace = current_schema()::regnamespace AND c.relkind IN ('r', 'p')
         ORDER BY c.relname, a.attnum`
      );
      return res.rows.map(({ keyPosition, ...col }) => ({ ...col, isKey: keyPosition >= 0 }));
    },
    /** Runs one query that cannot change anything: read-only transaction, 10 second limit. */
    async readOnlyQuery(sql, limit) {
      const client = await getPool().connect();
      // The extended protocol accepts a single statement only.
      const single = (text) => client.query({ text, rowMode: 'array', queryMode: 'extended' });
      try {
        await client.query('BEGIN TRANSACTION READ ONLY');
        await client.query("SET LOCAL statement_timeout = '10s'");
        let res;
        if (/^explain\b/i.test(sql)) {
          res = await single(sql);
        } else {
          await single(`DECLARE console_query NO SCROLL CURSOR FOR ${sql}`);
          res = await single(`FETCH ${Number(limit)} FROM console_query`);
        }
        return { columns: res.fields.map((f) => f.name), rows: res.rows };
      } finally {
        await client.query('ROLLBACK').catch(() => {});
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
