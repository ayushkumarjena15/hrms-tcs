import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { databaseApi } from '../../api/databaseApi';
import { formatCell } from './TableEditor';

const EXAMPLES = [
  ['Employees by department', 'SELECT department, COUNT(*) AS employees\nFROM employees\nGROUP BY department\nORDER BY employees DESC'],
  ['Pending leave', "SELECT id, employee, type, from_date, to_date, days\nFROM leave_requests\nWHERE status = 'Pending'"],
  ['Salary by department', 'SELECT department, SUM(salary_monthly) AS monthly_salary\nFROM employees\nGROUP BY department'],
];

export default function QueryRunner({ tables, onError }) {
  const [sql, setSql] = useState(EXAMPLES[0][1]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      setResult(await databaseApi.runQuery(sql));
    } catch (err) {
      setResult(null);
      if (err.locked) onError(err);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="hrms-card db-editor">
      <div className="db-toolbar">
        <h3>SQL query</h3>
        <div className="db-actions">
          {EXAMPLES.map(([label, text]) => (
            <button key={label} type="button" className="btn-outline btn-xs-pad" onClick={() => setSql(text)}>{label}</button>
          ))}
        </div>
      </div>
      <textarea
        className="db-sql"
        aria-label="SQL query"
        rows={7}
        spellCheck={false}
        value={sql}
        onChange={(e) => setSql(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run();
        }}
      />
      <div className="db-toolbar">
        <p className="muted-sm">Queries here can only read data. To change data, use the Tables tab.</p>
        <button type="button" className="btn-primary btn-xs-pad" onClick={run} disabled={busy || !sql.trim()}>
          <Play size={14} /> {busy ? 'Running...' : 'Run (Ctrl + Enter)'}
        </button>
      </div>
      {error && <p className="db-error" role="alert">{error}</p>}
      {result && (
        <>
          <p className="muted-sm">
            {result.limited ? `First ${result.rows.length.toLocaleString('en-IN')} rows shown.` : `${result.rows.length} rows`}
          </p>
          <div className="table-scroll-wrap db-grid">
            <table>
              <thead><tr>{result.columns.map((name, i) => <th key={i}>{name}</th>)}</tr></thead>
              <tbody>
                {result.rows.map((row, i) => <tr key={i}>{row.map((value, j) => <td key={j}>{formatCell(value)}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        </>
      )}
      <details className="db-schema">
        <summary>Table and column names</summary>
        {tables.map((t) => <p key={t.name}><strong>{t.name}</strong>: {t.columns.map((c) => c.name).join(', ')}</p>)}
      </details>
    </section>
  );
}
