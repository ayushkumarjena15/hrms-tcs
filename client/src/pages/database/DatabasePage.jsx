import React, { useCallback, useEffect, useState } from 'react';
import { Database, Download, History, Lock, Table2, Terminal } from 'lucide-react';
import { databaseApi, isDatabaseUnlocked, lockDatabase } from '../../api/databaseApi';
import QueryRunner from './QueryRunner';
import TableEditor, { tableLabel } from './TableEditor';
import PasswordInput from '../auth/PasswordInput';

const AUDIT_TABLE = 'database_audit';

function UnlockForm({ onUnlocked }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await databaseApi.unlock(password);
      onUnlocked();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form className="hrms-card db-unlock" data-untracked onSubmit={handleSubmit}>
      <Lock size={26} className="txt-blue" />
      <h3>Enter your password to open the database</h3>
      <p className="muted-sm">This area holds all company data. It locks again after 30 minutes.</p>
      <label>
        Your password
        <PasswordInput
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
        />
      </label>
      {error && <p className="db-error" role="alert">{error}</p>}
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Opening...' : 'Open database'}</button>
    </form>
  );
}

/** Super Admin console for every table in the company database. */
export default function DatabasePage({ onShowToast }) {
  const [unlocked, setUnlocked] = useState(isDatabaseUnlocked);
  const [tab, setTab] = useState('tables');
  const [info, setInfo] = useState(null);
  const [selected, setSelected] = useState('');
  const [filter, setFilter] = useState('');
  const [downloading, setDownloading] = useState(false);

  const handleError = useCallback(
    (err) => {
      if (err.locked) setUnlocked(false);
      onShowToast(err.message, 'info');
    },
    [onShowToast]
  );

  const loadTables = useCallback(async () => {
    try {
      setInfo(await databaseApi.listTables());
    } catch (err) {
      handleError(err);
    }
  }, [handleError]);

  useEffect(() => {
    if (unlocked) loadTables();
  }, [unlocked, loadTables]);

  if (!unlocked) {
    return (
      <div className="module-page">
        <div className="module-header">
          <div>
            <h2>Database</h2>
            <p>View and change all company data.</p>
          </div>
        </div>
        <UnlockForm onUnlocked={() => setUnlocked(true)} />
      </div>
    );
  }

  const tables = (info?.tables || []).filter((t) => t.name !== AUDIT_TABLE);
  const auditTable = info?.tables.find((t) => t.name === AUDIT_TABLE);
  const current = tables.find((t) => t.name === selected) || tables.find((t) => t.name === 'employees') || tables[0];
  const shown = tables.filter((t) => tableLabel(t.name).toLowerCase().includes(filter.trim().toLowerCase()));

  const handleDownloadAll = async () => {
    setDownloading(true);
    try {
      await databaseApi.downloadAll();
    } catch (err) {
      handleError(err);
    } finally {
      setDownloading(false);
    }
  };

  const tabs = [
    { id: 'tables', label: 'Tables', icon: Table2 },
    { id: 'query', label: 'SQL query', icon: Terminal },
    { id: 'activity', label: 'Activity log', icon: History },
  ];

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Database</h2>
          <p>{info ? `${info.provider} · ${tables.length} tables` : 'Loading...'}</p>
        </div>
        <div className="db-actions">
          <button type="button" className="btn-outline" onClick={handleDownloadAll} disabled={downloading}>
            <Download size={15} /> {downloading ? 'Preparing...' : 'Download all data'}
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => {
              lockDatabase();
              setUnlocked(false);
            }}
          >
            <Lock size={15} /> Lock
          </button>
        </div>
      </div>

      <div className="subtab-bar">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" className={tab === id ? 'subtab-btn active' : 'subtab-btn'} onClick={() => setTab(id)}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {tab === 'tables' && current && (
        <div className="db-layout">
          <nav className="hrms-card db-table-list" aria-label="Tables">
            <input
              type="search"
              aria-label="Find a table"
              placeholder="Find a table"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            {shown.map((t) => (
              <button
                key={t.name}
                type="button"
                className={t.name === current.name ? 'active' : ''}
                aria-current={t.name === current.name || undefined}
                onClick={() => setSelected(t.name)}
              >
                <Database size={13} />
                <span>{tableLabel(t.name)}</span>
                <small>{t.rowCount.toLocaleString('en-IN')}</small>
              </button>
            ))}
            {shown.length === 0 && <p className="muted-sm">No table found.</p>}
          </nav>
          <TableEditor key={current.name} table={current} onChanged={loadTables} onError={handleError} onShowToast={onShowToast} />
        </div>
      )}
      {tab === 'query' && <QueryRunner tables={info?.tables || []} onError={handleError} />}
      {tab === 'activity' && auditTable && (
        <TableEditor table={auditTable} newestFirst onChanged={loadTables} onError={handleError} onShowToast={onShowToast} />
      )}
    </div>
  );
}
