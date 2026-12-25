import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Eye, KeyRound, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { databaseApi } from '../../api/databaseApi';
import { DeleteRowDialog, RowDialog } from './RowDialogs';

const PAGE_SIZE = 50;

export const tableLabel = (name) =>
  name === 'database_audit' ? 'Activity log' : name[0].toUpperCase() + name.slice(1).replaceAll('_', ' ');

export function formatCell(value) {
  if (value === null || value === undefined) return <span className="db-null">empty</span>;
  if (typeof value === 'boolean') return <span className={value ? 'pill-green' : 'pill-slate'}>{value ? 'Yes' : 'No'}</span>;
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return text.length > 120 ? `${text.slice(0, 120)}…` : text;
}

export default function TableEditor({ table, newestFirst = false, onChanged, onError, onShowToast }) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState({
    page: 1,
    search: '',
    column: '',
    sort: newestFirst ? 'id' : '',
    direction: newestFirst ? 'desc' : 'asc',
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const result = await databaseApi.readRows(table.name, { ...query, pageSize: PAGE_SIZE });
      // A slower, older answer must not replace a newer one.
      if (request === latest.current) setData(result);
    } catch (err) {
      if (request === latest.current) onError(err);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [table.name, query, onError]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((q) => (q.search === text.trim() ? q : { ...q, search: text.trim(), page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [text]);

  const keys = table.columns.filter((c) => c.isKey).map((c) => c.name);
  const canEdit = !table.readOnly && keys.length > 0;
  const total = data?.total || 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const keyOf = (row) => Object.fromEntries(keys.map((k) => [k, row[k]]));

  const sortBy = (name) =>
    setQuery((q) => ({ ...q, page: 1, sort: name, direction: q.sort === name && q.direction === 'asc' ? 'desc' : 'asc' }));

  const finish = (message) => {
    setDialog(null);
    onShowToast(message);
    load();
    onChanged();
  };

  const handleSave = async (values) => {
    if (dialog.type === 'add') {
      await databaseApi.insertRow(table.name, values);
      finish('Row added.');
    } else {
      await databaseApi.updateRow(table.name, keyOf(dialog.row), values);
      finish('Row saved.');
    }
  };

  const handleDelete = async () => {
    await databaseApi.deleteRow(table.name, keyOf(dialog.row));
    if (data.rows.length === 1 && query.page > 1) setQuery((q) => ({ ...q, page: q.page - 1 }));
    finish('Row deleted.');
  };

  return (
    <section className="hrms-card db-editor">
      <div className="db-toolbar">
        <h3>{tableLabel(table.name)}</h3>
        <div className="db-search">
          <Search size={14} />
          <input type="search" aria-label="Search rows" placeholder="Search rows" value={text} onChange={(e) => setText(e.target.value)} />
          <select
            aria-label="Search in"
            value={query.column}
            onChange={(e) => setQuery((q) => ({ ...q, column: e.target.value, page: 1 }))}
          >
            <option value="">All columns</option>
            {table.columns.map((c) => <option key={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div className="db-actions">
          <button type="button" className="btn-outline btn-xs-pad" onClick={load} aria-label="Refresh" title="Refresh">
            <RefreshCw size={14} />
          </button>
          <button type="button" className="btn-outline btn-xs-pad" onClick={() => databaseApi.downloadTable(table.name).catch(onError)}>
            <Download size={14} /> CSV
          </button>
          {canEdit && !table.insertNote && (
            <button type="button" className="btn-primary btn-xs-pad" onClick={() => setDialog({ type: 'add' })}>
              <Plus size={14} /> Add row
            </button>
          )}
        </div>
      </div>
      {table.insertNote && <p className="muted-sm">{table.insertNote}</p>}

      <div className="table-scroll-wrap db-grid" aria-busy={loading}>
        <table>
          <thead>
            <tr>
              <th className="db-row-actions">Actions</th>
              {table.columns.map((c) => (
                <th key={c.name} aria-sort={query.sort === c.name ? (query.direction === 'asc' ? 'ascending' : 'descending') : undefined}>
                  <button type="button" onClick={() => sortBy(c.name)}>
                    {c.isKey && <KeyRound size={11} aria-label="Key" />} {c.name}
                    {query.sort === c.name && (query.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                    <small>{c.type}</small>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.rows.map((row, i) => (
              <tr key={keys.length ? JSON.stringify(keyOf(row)) : i}>
                {canEdit ? (
                  <td className="db-row-actions">
                    <button type="button" aria-label="Edit row" title="Edit" onClick={() => setDialog({ type: 'edit', row })}>
                      <Pencil size={14} />
                    </button>
                    <button type="button" aria-label="Delete row" title="Delete" className="danger" onClick={() => setDialog({ type: 'delete', row })}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                ) : (
                  <td className="db-row-actions">
                    <button type="button" aria-label="View row" title="View" onClick={() => setDialog({ type: 'view', row })}>
                      <Eye size={14} />
                    </button>
                  </td>
                )}
                {table.columns.map((c) => <td key={c.name}>{formatCell(row[c.name])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {data && data.rows.length === 0 && (
          <div className="admin-empty-box">{query.search ? 'No rows match your search.' : 'This table is empty.'}</div>
        )}
        {!data && loading && <div className="admin-empty-box">Loading...</div>}
      </div>

      <div className="db-pager">
        <span>
          {total === 0
            ? '0 rows'
            : `${((query.page - 1) * PAGE_SIZE + 1).toLocaleString('en-IN')}–${Math.min(query.page * PAGE_SIZE, total).toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')} rows`}
        </span>
        <div className="db-actions">
          <button type="button" className="btn-outline btn-xs-pad" disabled={query.page <= 1} onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}>
            <ChevronLeft size={14} /> Previous
          </button>
          <span>Page {query.page} of {pages}</span>
          <button type="button" className="btn-outline btn-xs-pad" disabled={query.page >= pages} onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}>
            Next <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {['add', 'edit', 'view'].includes(dialog?.type) && (
        <RowDialog readOnly={dialog.type === 'view'} table={table} row={dialog.row} title={tableLabel(table.name)} onSave={handleSave} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'delete' && (
        <DeleteRowDialog rowKey={keyOf(dialog.row)} title={tableLabel(table.name)} onDelete={handleDelete} onClose={() => setDialog(null)} />
      )}
    </section>
  );
}
