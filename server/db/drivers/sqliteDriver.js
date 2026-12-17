import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, '../sqliteSchema.sql');
const DEFAULT_DB_PATH = path.resolve(__dirname, '../../data/hrms.db');

let dbInstance = null;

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
        ['employees', 'reporting_manager_id', "TEXT DEFAULT 'EMP1006'"],
        ['leave_balances', 'carry_forward', 'REAL NOT NULL DEFAULT 0'],
        ['leave_balances', 'lapsed', 'REAL NOT NULL DEFAULT 0'],
        ['leave_requests', 'approver_chain', "TEXT NOT NULL DEFAULT 'Reporting Manager → HR Admin'"],
        ['leave_requests', 'is_proxy', 'INTEGER NOT NULL DEFAULT 0'],
        ['hr_requests', 'details', "TEXT NOT NULL DEFAULT ''"],
        ['reimbursements', 'purpose', "TEXT NOT NULL DEFAULT ''"],
        ['reimbursements', 'travel_city', "TEXT NOT NULL DEFAULT ''"],
        ['reimbursements', 'travel_dates', "TEXT NOT NULL DEFAULT ''"],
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
    async close() {
      if (dbInstance) {
        dbInstance.close();
        dbInstance = null;
      }
    },
  };
}
