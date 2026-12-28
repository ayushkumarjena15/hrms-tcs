import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { INDEXES } from '../indexes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, '../sqliteSchema.sql');
const DEFAULT_DB_PATH = path.resolve(__dirname, '../../data/hrms.db');

const READ_ONLY_SCRIPT = path.join(__dirname, 'sqliteReadOnly.js');

let dbInstance = null;

function readPostgresTypes() {
  const sql = fsSync.readFileSync(path.join(__dirname, '../schema.sql'), 'utf8');
  const types = new Map();
  for (const [, table, body] of sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\n\);/g)) {
    for (const [, column, type] of body.matchAll(/^ {2}(\w+) (BOOLEAN|JSONB)\b/gm)) {
      types.set(`${table}.${column}`, type.toLowerCase());
    }
  }
  return types;
}

export function getSqlitePath() {
  const configured = (process.env.SQLITE_PATH || '').trim();
  return configured ? path.resolve(configured) : DEFAULT_DB_PATH;
}

function getDb() {
  if (!dbInstance) {
    const dbPath = getSqlitePath();
    fsSync.mkdirSync(path.dirname(dbPath), { recursive: true });
    dbInstance = new DatabaseSync(dbPath);
    dbInstance.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  }
  return dbInstance;
}

function normalizeParam(val) {
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val === undefined) return null;
  return val;
}

function prepareQuery(sql, params = []) {
  const orderedParams = [];
  const convertedSql = sql.replace(/\$(\d+)/g, (_, num) => {
    orderedParams.push(normalizeParam(params[Number(num) - 1]));
    return '?';
  });
  return { convertedSql, orderedParams };
}

function createRunner(db) {
  return {
    async all(sql, params = []) {
      const { convertedSql, orderedParams } = prepareQuery(sql, params);
      return db.prepare(convertedSql).all(...orderedParams).map((row) => ({ ...row }));
    },
    async get(sql, params = []) {
      const { convertedSql, orderedParams } = prepareQuery(sql, params);
      const row = db.prepare(convertedSql).get(...orderedParams);
      return row ? { ...row } : null;
    },
    async run(sql, params = []) {
      const { convertedSql, orderedParams } = prepareQuery(sql, params);
      return db.prepare(convertedSql).run(...orderedParams);
    },
  };
}

export function createSqliteDriver() {
  return {
    kind: 'sqlite',
    async initSchema() {
      const db = getDb();
      const schemaSql = await fs.readFile(SCHEMA_PATH, 'utf8');
      db.exec(schemaSql);
      const migrations = [
        ['employees', 'city', "TEXT NOT NULL DEFAULT 'Gurugram'"],
        ['employees', 'employment_type', "TEXT NOT NULL DEFAULT 'Full-Time Employee'"],
        ['employees', 'reporting_manager_id', 'TEXT'],
        ['employees', 'joining_date', 'TEXT'],
        ['leave_balances', 'carry_forward', 'REAL NOT NULL DEFAULT 0'],
        ['leave_balances', 'lapsed', 'REAL NOT NULL DEFAULT 0'],
        ['leave_requests', 'approver_chain', "TEXT NOT NULL DEFAULT 'Reporting Manager → HR Admin'"],
        ['leave_requests', 'is_proxy', 'INTEGER NOT NULL DEFAULT 0'],
        ['hr_requests', 'details', "TEXT NOT NULL DEFAULT ''"],
        ['reimbursements', 'purpose', "TEXT NOT NULL DEFAULT ''"],
        ['reimbursements', 'travel_city', "TEXT NOT NULL DEFAULT ''"],
        ['reimbursements', 'travel_dates', "TEXT NOT NULL DEFAULT ''"],
        ['punch_state', 'punch_date', 'TEXT'],
        ['punch_logs', 'punch_date', 'TEXT'],
        ['punch_logs', 'latitude', 'REAL'],
        ['punch_logs', 'longitude', 'REAL'],
        ['punch_logs', 'accuracy_m', 'REAL'],
        ['punch_logs', 'is_proxy', 'INTEGER NOT NULL DEFAULT 0'],
        ['punch_logs', 'proxy_by_id', 'TEXT'],
        ['punch_logs', 'proxy_by_name', 'TEXT'],
        ['punch_logs', 'proxy_note', 'TEXT'],
        ['users', 'session_version', 'INTEGER NOT NULL DEFAULT 1'],
        ['users', 'must_change_password', 'INTEGER NOT NULL DEFAULT 0'],
        ['users', 'tutorial_done', 'INTEGER NOT NULL DEFAULT 0'],
        ['leave_requests', 'employee_id', 'TEXT'],
        ['hr_requests', 'employee_id', 'TEXT'],
        ['reimbursements', 'employee_id', 'TEXT'],
        ['users', 'company_id', 'TEXT'],
        ['employees', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['attendance_regularizations', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['leave_balances', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['leave_rules', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['holidays', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['leave_requests', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['hr_requests', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['reimbursements', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['onboarding_records', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['offboarding_requests', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['announcements', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['announcements', 'image_url', 'TEXT'],
        ['policies', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['notifications', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['app_settings', 'company_id', "TEXT NOT NULL DEFAULT 'cmp-trusent'"],
        ['attendance_regularizations', 'in_time', 'TEXT'],
        ['attendance_regularizations', 'out_time', 'TEXT'],
        ['attendance_regularizations', 'punched_in', 'TEXT'],
        ['attendance_regularizations', 'punched_out', 'TEXT'],
        ['attendance_regularizations', 'decided_by', 'TEXT'],
        ['attendance_regularizations', 'decided_role', 'TEXT'],
        ['attendance_regularizations', 'decided_at', 'TEXT'],
        ['leave_requests', 'decided_by', 'TEXT'],
        ['leave_requests', 'decided_role', 'TEXT'],
        ['leave_requests', 'decided_at', 'TEXT'],
        ['leave_requests', 'edited_by', 'TEXT'],
        ['leave_requests', 'edited_at', 'TEXT'],
        ['hr_requests', 'sent_to', 'TEXT'],
        ['hr_requests', 'decided_by', 'TEXT'],
        ['hr_requests', 'decided_role', 'TEXT'],
        ['hr_requests', 'decided_at', 'TEXT'],
        ['reimbursements', 'decided_by', 'TEXT'],
        ['reimbursements', 'decided_role', 'TEXT'],
        ['reimbursements', 'decided_at', 'TEXT'],
      ];
      const colCache = new Map();
      for (const [table, col, def] of migrations) {
        if (!colCache.has(table)) {
          const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
          colCache.set(table, new Set(cols));
        }
        if (!colCache.get(table).has(col)) {
          db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
          colCache.get(table).add(col);
        }
      }
      for (const sql of INDEXES) db.exec(sql);
    },
    async getMeta() {
      const db = getDb();
      const row = db.prepare('SELECT sqlite_version() AS version').get();
      return {
        provider: 'SQLite (Local Database)',
        host: path.relative(path.resolve(__dirname, '../../..'), getSqlitePath()).replace(/\\/g, '/'),
        version: `SQLite ${row?.version || '3'}`,
      };
    },
    async all(sql, params) {
      return createRunner(getDb()).all(sql, params);
    },
    async get(sql, params) {
      return createRunner(getDb()).get(sql, params);
    },
    async run(sql, params) {
      return createRunner(getDb()).run(sql, params);
    },
    async tx(fn) {
      const db = getDb();
      const runner = createRunner(db);
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = await fn(runner);
        db.exec('COMMIT');
        return result;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
    async describeColumns() {
      const db = getDb();
      // SQLite stores booleans as numbers and JSON as text, so the real types come from the PostgreSQL schema.
      const types = readPostgresTypes();
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
        .all();
      return tables.flatMap(({ name: table }) =>
        db.prepare('SELECT * FROM pragma_table_info(?)').all(table).map((col) => ({
          table,
          name: col.name,
          type: types.get(`${table}.${col.name}`) || col.type.toLowerCase(),
          required: Boolean(col.notnull) || col.pk > 0,
          hasDefault: col.dflt_value !== null || (col.pk > 0 && col.type === 'INTEGER'),
          isKey: col.pk > 0,
        }))
      );
    },
    /** Runs one query that cannot change anything, in a separate process that is stopped after 10 seconds. */
    async readOnlyQuery(sql, limit) {
      const input = JSON.stringify({ path: getSqlitePath(), sql, limit });
      return new Promise((resolve, reject) => {
        const child = execFile(
          process.execPath,
          ['--no-warnings', READ_ONLY_SCRIPT],
          { timeout: 10000, maxBuffer: 64 * 1024 * 1024, env: {} },
          (err, stdout) => {
            if (err) return reject(new Error('The query took too long or returned too much data.'));
            const out = JSON.parse(stdout);
            return out.error ? reject(new Error(out.error)) : resolve(out);
          }
        );
        child.stdin.end(input);
      });
    },
    async close() {
      if (dbInstance) {
        dbInstance.close();
        dbInstance = null;
      }
    },
  };
}
