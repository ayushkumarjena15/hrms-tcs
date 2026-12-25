import { API_BASE, clearAuthSession, getAuthToken, reportsSave } from './hrmsApi';

// Kept in memory only: reloading the page or signing out locks the database again.
let databaseKey = '';

export const isDatabaseUnlocked = () => Boolean(databaseKey);
export function lockDatabase() {
  databaseKey = '';
}

const request = (path, options = {}) => reportsSave(options.method, () => sendRequest(path, options));

async function sendRequest(path, { method = 'GET', body }) {
  let res;
  try {
    res = await fetch(`${API_BASE}/database${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
        'X-Database-Key': databaseKey,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Please check your connection and try again.');
  }
  if (res.ok) return res;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    lockDatabase();
    clearAuthSession();
    window.location.reload();
  }
  const err = new Error(data.error || `Request failed with status ${res.status}`);
  err.locked = data.code === 'DATABASE_LOCKED';
  if (err.locked) lockDatabase();
  throw err;
}

const json = async (path, options) => (await request(path, options)).json();
const rowsPath = (table) => `/tables/${encodeURIComponent(table)}/rows`;

async function download(path, fileName) {
  const url = URL.createObjectURL(await (await request(path)).blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const databaseApi = {
  async unlock(password) {
    databaseKey = (await json('/unlock', { method: 'POST', body: { password } })).key;
  },
  listTables: () => json('/tables'),
  readRows: (table, query) => json(`${rowsPath(table)}?${new URLSearchParams(query)}`),
  insertRow: (table, values) => json(rowsPath(table), { method: 'POST', body: { values } }),
  updateRow: (table, key, values) => json(rowsPath(table), { method: 'PATCH', body: { key, values } }),
  deleteRow: (table, key) => json(rowsPath(table), { method: 'DELETE', body: { key } }),
  runQuery: (sql) => json('/query', { method: 'POST', body: { sql } }),
  downloadTable: (table) => download(`/tables/${encodeURIComponent(table)}/export`, `${table}.csv`),
  downloadAll: () => download('/export', `hrms-data-${new Date().toISOString().slice(0, 10)}.json`),
};
