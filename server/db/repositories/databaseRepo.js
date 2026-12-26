import { httpError } from '../../utils/httpError.js';
import { parseJsonSafe } from '../mappers.js';

const QUERY_ROW_LIMIT = 1000;
const EXPORT_CHUNK = 1000;
const ROLES = ['super_admin', 'hr_admin', 'manager', 'employee'];
const PASSWORD_HASH = /[0-9a-f]{32}:[0-9a-f]{128}/g;

// hidden: never leaves the server. locked: shown, but cannot be edited.
const TABLE_RULES = {
  users: {
    hidden: ['password_hash'],
    locked: ['session_version', 'must_change_password'],
    noInsert: 'Logins are created in Employee Directory, so that a password is set.',
  },
  contact_verifications: { hidden: ['code_hash'], noInsert: 'Verified contacts are created when an employee enters the code from the email.' },
  support_tickets: { hidden: ['screenshot'], noInsert: 'Tickets are raised on the Support Tickets page.' },
  payroll_proofs: { hidden: ['file'], noInsert: 'Proofs are added on the Payroll page.' },
  database_audit: { readOnly: true },
};

function kindOf(type) {
  if (/^bool/.test(type)) return 'boolean';
  if (/^json/.test(type)) return 'json';
  if (/^(small|big)?int|^serial|^integer/.test(type)) return 'integer';
  if (/^(numeric|real|double|decimal|float)/.test(type)) return 'number';
  return 'text';
}

function toDbValue(column, value) {
  if (value === null || value === undefined) {
    if (column.required) throw httpError(400, `${column.name} cannot be empty.`);
    return null;
  }
  switch (column.kind) {
    case 'boolean':
      if (typeof value !== 'boolean') throw httpError(400, `${column.name} must be true or false.`);
      return value;
    case 'integer':
    case 'number': {
      const n = String(value).trim() === '' ? NaN : Number(value);
      if (!Number.isFinite(n) || (column.kind === 'integer' && !Number.isSafeInteger(n))) {
        throw httpError(400, `${column.name} must be a ${column.kind === 'integer' ? 'whole ' : ''}number.`);
      }
      return n;
    }
    case 'json':
      return JSON.stringify(value);
    default:
      if (typeof value === 'object') throw httpError(400, `${column.name} must be text.`);
      return String(value);
  }
}

/** Turns a database rejection (duplicate, missing or wrong value) into a message for the screen. */
function asUserError(err) {
  const rejected = /^(22|23)/.test(err.code || '') || (err.code === 'ERR_SQLITE_ERROR' && (err.errcode & 0xff) === 19);
  return !err.status && rejected ? httpError(400, `The database refused this: ${err.message}`) : err;
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  let text = typeof value === 'object' && !(value instanceof Date) ? JSON.stringify(value) : value instanceof Date ? value.toISOString() : String(value);
  // Stops Excel from running a text value as a formula.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** The Super Admin database console. Table and column names always come from the database itself, never from the request. */
export function createDatabaseRepository(driver) {
  async function readSchema() {
    const tables = new Map();
    for (const { table, ...col } of await driver.describeColumns()) {
      const rules = TABLE_RULES[table] || {};
      if (!tables.has(table)) {
        tables.set(table, {
          name: table,
          readOnly: Boolean(rules.readOnly),
          insertNote: rules.noInsert || '',
          columns: [],
        });
      }
      if (rules.hidden?.includes(col.name)) continue;
      tables.get(table).columns.push({ ...col, kind: kindOf(col.type), locked: Boolean(rules.locked?.includes(col.name)) });
    }
    return tables;
  }

  async function getTable(name, { forChange = false } = {}) {
    const table = (await readSchema()).get(name);
    if (!table) throw httpError(404, 'Table not found.');
    if (forChange && table.readOnly) throw httpError(403, 'The activity log cannot be changed.');
    return table;
  }

  const columnList = (table) => table.columns.map((c) => `"${c.name}"`).join(', ');
  const keyColumns = (table) => table.columns.filter((c) => c.isKey);
  const orderByKey = (table) => (keyColumns(table).length ? keyColumns(table) : table.columns).map((c) => `"${c.name}"`);

  /** Same value types from both databases. */
  function readRow(table, row) {
    return Object.fromEntries(
      table.columns.map(({ name, kind }) => {
        const value = row[name];
        if (value === null || value === undefined) return [name, null];
        if (kind === 'boolean') return [name, Boolean(value)];
        if (kind === 'json') return [name, parseJsonSafe(value, value)];
        if (kind === 'number') return [name, Number(value)];
        return [name, value];
      })
    );
  }

  async function log(runner, actor, action, { table = null, details = '', before = null, after = null } = {}) {
    await runner.run(
      `INSERT INTO database_audit (user_id, user_name, action, table_name, details, before_data, after_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [actor.id, actor.name, action, table, details, before && JSON.stringify(before), after && JSON.stringify(after)]
    );
  }

  const logUnlock = (actor) => log(driver, actor, 'Open database');

  async function listTables() {
    const tables = [...(await readSchema()).values()];
    const counts = await Promise.all(tables.map((t) => driver.get(`SELECT COUNT(*) AS count FROM "${t.name}"`)));
    return tables.map((t, i) => ({ ...t, rowCount: Number(counts[i].count) }));
  }

  async function readTable(name, { page, pageSize, search, column, sort, descending }) {
    const table = await getTable(name);
    const params = [];
    let where = '';
    if (search) {
      const searched = column ? table.columns.filter((c) => c.name === column) : table.columns;
      if (!searched.length) throw httpError(400, 'Column not found.');
      params.push(`%${search.toLowerCase().replace(/[\\%_]/g, '\\$&')}%`);
      where = `WHERE ${searched.map((c) => `LOWER(CAST("${c.name}" AS TEXT)) LIKE $1 ESCAPE '\\'`).join(' OR ')}`;
    }
    if (sort && !table.columns.some((c) => c.name === sort)) throw httpError(400, 'Column not found.');
    const order = [...(sort ? [`"${sort}" ${descending ? 'DESC' : 'ASC'}`] : []), ...orderByKey(table)].join(', ');
    const [total, rows] = await Promise.all([
      driver.get(`SELECT COUNT(*) AS count FROM "${name}" ${where}`, params),
      driver.all(
        `SELECT ${columnList(table)} FROM "${name}" ${where} ORDER BY ${order} LIMIT ${Number(pageSize)} OFFSET ${Number((page - 1) * pageSize)}`,
        params
      ),
    ]);
    return { total: Number(total.count), rows: rows.map((row) => readRow(table, row)) };
  }

  function readValues(table, values, { inserting }) {
    const entries = Object.entries(values && typeof values === 'object' ? values : {});
    if (!entries.length) throw httpError(400, 'Nothing to save.');
    return entries.map(([name, value]) => {
      const column = table.columns.find((c) => c.name === name);
      if (!column) throw httpError(400, `Column ${name} not found.`);
      if (column.locked || (column.isKey && !inserting)) throw httpError(400, `${name} cannot be changed here.`);
      if (table.name === 'users' && name === 'role' && !ROLES.includes(value)) {
        throw httpError(400, `role must be one of: ${ROLES.join(', ')}.`);
      }
      return [name, toDbValue(column, value)];
    });
  }

  function whereKey(table, key, offset = 0) {
    const columns = keyColumns(table);
    if (!columns.length) throw httpError(400, 'This table has no key, so single rows cannot be changed.');
    if (columns.some((c) => key?.[c.name] === undefined || key[c.name] === null)) throw httpError(400, 'Row key is missing.');
    return {
      where: columns.map((c, i) => `"${c.name}" = $${offset + i + 1}`).join(' AND '),
      params: columns.map((c) => toDbValue(c, key[c.name])),
    };
  }

  async function change(work) {
    try {
      return await driver.tx(work);
    } catch (err) {
      throw asUserError(err);
    }
  }

  async function findRow(runner, table, key) {
    const { where, params } = whereKey(table, key);
    const row = await runner.get(`SELECT ${columnList(table)} FROM "${table.name}" WHERE ${where}`, params);
    if (!row) throw httpError(404, 'This row no longer exists. Refresh the table.');
    return readRow(table, row);
  }

  async function insertRow(actor, name, values) {
    const table = await getTable(name, { forChange: true });
    if (table.insertNote) throw httpError(400, table.insertNote);
    const entries = readValues(table, values, { inserting: true });
    return change(async (runner) => {
      const [row] = await runner.all(
        `INSERT INTO "${name}" (${entries.map(([c]) => `"${c}"`).join(', ')})
         VALUES (${entries.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING ${columnList(table)}`,
        entries.map(([, v]) => v)
      );
      const after = readRow(table, row);
      await log(runner, actor, 'Add row', { table: name, after });
      return after;
    });
  }

  async function updateRow(actor, name, key, values) {
    const table = await getTable(name, { forChange: true });
    const entries = readValues(table, values, { inserting: false });
    if (name === 'users' && key?.id === actor.id && entries.some(([c]) => c === 'role' || c === 'is_active')) {
      throw httpError(403, 'You cannot change your own role or block your own login.');
    }
    return change(async (runner) => {
      const before = await findRow(runner, table, key);
      const { where, params } = whereKey(table, key, entries.length);
      await runner.run(
        `UPDATE "${name}" SET ${entries.map(([c], i) => `"${c}" = $${i + 1}`).join(', ')} WHERE ${where}`,
        [...entries.map(([, v]) => v), ...params]
      );
      const after = await findRow(runner, table, key);
      await log(runner, actor, 'Edit row', { table: name, before, after });
      return after;
    });
  }

  async function deleteRow(actor, name, key) {
    const table = await getTable(name, { forChange: true });
    if (name === 'users' && key?.id === actor.id) throw httpError(403, 'You cannot delete your own login.');
    return change(async (runner) => {
      const before = await findRow(runner, table, key);
      const { where, params } = whereKey(table, key);
      await runner.run(`DELETE FROM "${name}" WHERE ${where}`, params);
      await log(runner, actor, 'Delete row', { table: name, before });
      return { deleted: true };
    });
  }

  async function runQuery(actor, text) {
    const sql = String(text || '').trim().replace(/;\s*$/, '');
    if (!/^(select|with|values|explain)\b/i.test(sql)) {
      throw httpError(400, 'Only queries that read data can run here (SELECT). Use the Tables tab to change data.');
    }
    await log(driver, actor, 'Run query', { details: sql.slice(0, 5000) });
    let result;
    try {
      result = await driver.readOnlyQuery(sql, QUERY_ROW_LIMIT);
    } catch (err) {
      throw httpError(400, err.message);
    }
    // A query can rename columns, so saved password hashes are recognised by their shape.
    const rows = JSON.parse(JSON.stringify(result.rows).replace(PASSWORD_HASH, '[hidden]'));
    return { columns: result.columns, rows, limited: rows.length >= QUERY_ROW_LIMIT };
  }

  async function* readAllRows(table) {
    for (let offset = 0; ; offset += EXPORT_CHUNK) {
      const rows = await driver.all(
        `SELECT ${columnList(table)} FROM "${table.name}" ORDER BY ${orderByKey(table).join(', ')} LIMIT ${EXPORT_CHUNK} OFFSET ${offset}`
      );
      yield* rows.map((row) => readRow(table, row));
      if (rows.length < EXPORT_CHUNK) return;
    }
  }

  async function exportCsv(actor, name) {
    const table = await getTable(name);
    await log(driver, actor, 'Download table', { table: name });
    return (async function* lines() {
      yield `\uFEFF${table.columns.map((c) => c.name).join(',')}\r\n`;
      for await (const row of readAllRows(table)) {
        yield `${table.columns.map((c) => csvCell(row[c.name])).join(',')}\r\n`;
      }
    })();
  }

  async function exportAll(actor) {
    const tables = [...(await readSchema()).values()];
    await log(driver, actor, 'Download all data');
    return (async function* json() {
      yield `{"exportedAt":${JSON.stringify(new Date().toISOString())},"tables":{`;
      for (const [i, table] of tables.entries()) {
        yield `${i ? ',' : ''}\n${JSON.stringify(table.name)}:[`;
        let first = true;
        for await (const row of readAllRows(table)) {
          yield `${first ? '' : ','}\n${JSON.stringify(row)}`;
          first = false;
        }
        yield ']';
      }
      yield '}}';
    })();
  }

  return { logUnlock, listTables, readTable, insertRow, updateRow, deleteRow, runQuery, exportCsv, exportAll };
}
