import { DatabaseSync } from 'node:sqlite';

let input = '';
for await (const chunk of process.stdin) input += chunk;
const { path, sql, limit } = JSON.parse(input);

let out;
try {
  const db = new DatabaseSync(path, { readOnly: true });
  // SQLite silently ignores everything after the first statement. As a subquery, a second one is an error.
  if (!/^explain\b/i.test(sql)) db.prepare(`SELECT * FROM (${sql}\n)`);
  const statement = db.prepare(sql);
  const columns = statement.columns().map((c) => c.name);
  statement.setReturnArrays(true);
  const rows = [];
  for (const row of statement.iterate()) {
    rows.push(row);
    if (rows.length >= limit) break;
  }
  out = { columns, rows };
} catch (err) {
  out = { error: err.message };
}
process.stdout.write(JSON.stringify(out));
