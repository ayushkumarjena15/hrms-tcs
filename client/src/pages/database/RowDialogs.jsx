import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const toText = (column, value) => {
  if (value === null || value === undefined) return '';
  return column.kind === 'json' ? JSON.stringify(value, null, 2) : String(value);
};

/** Turns what was typed into the value to save. An empty box clears the value where the column allows it. */
function fromText(column, text) {
  if (text === '' && !(column.kind === 'text' && column.required)) return null;
  if (column.kind === 'boolean') return text === 'true';
  if (column.kind === 'json') {
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`${column.name} is not valid JSON.`);
    }
  }
  return text;
}

function Dialog({ title, wide, busy, error, onClose, onSubmit, children, submit }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  return (
    <div className="modal-backdrop">
      <form className={`modal-box db-dialog ${wide ? 'modal-lg' : ''}`} role="dialog" aria-modal="true" aria-label={title} onSubmit={onSubmit}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="icon-btn-sm" aria-label="Close" onClick={onClose} disabled={busy}><X size={16} /></button>
        </div>
        {children}
        {error && <p className="db-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn-outline" onClick={onClose} disabled={busy}>{submit ? 'Cancel' : 'Close'}</button>
          {submit}
        </div>
      </form>
    </div>
  );
}

function useSubmit(action) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return { error, busy, onSubmit };
}

export function RowDialog({ readOnly = false, table, row, title, onSave, onClose }) {
  const isNew = !row;
  const [form, setForm] = useState(() => Object.fromEntries(table.columns.map((c) => [c.name, toText(c, row?.[c.name])])));

  const { error, busy, onSubmit } = useSubmit(async () => {
    // Send only what was filled in or changed. The database fills in its own defaults.
    const changed = table.columns.filter((c) => form[c.name] !== toText(c, row?.[c.name]));
    if (!changed.length) throw new Error('Nothing has been changed.');
    await onSave(Object.fromEntries(changed.map((c) => [c.name, fromText(c, form[c.name])])));
  });

  return (
    <Dialog
      wide
      title={`${readOnly ? 'View row' : isNew ? 'Add row' : 'Edit row'} · ${title}`}
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={onSubmit}
      submit={!readOnly && <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>}
    >
      <div className="db-fields">
        {table.columns.map((c) => {
          const props = {
            value: form[c.name],
            disabled: readOnly || c.locked || (c.isKey && !isNew),
            onChange: (e) => setForm({ ...form, [c.name]: e.target.value }),
          };
          const long = c.kind === 'json' || form[c.name].length > 60;
          const needed = isNew && c.required && !c.hasDefault;
          return (
            <label key={c.name} className={long ? 'wide' : undefined}>
              <span>{c.name}{needed && ' *'} <small>{c.type}{isNew && c.hasDefault ? ', filled in if empty' : ''}</small></span>
              {c.kind === 'boolean' ? (
                <select {...props}>
                  <option value="">{isNew ? 'Not set' : 'Empty'}</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              ) : long ? (
                <textarea rows={c.kind === 'json' ? 6 : 3} spellCheck={c.kind !== 'json'} {...props} />
              ) : (
                <input type="text" inputMode={c.kind === 'integer' || c.kind === 'number' ? 'decimal' : undefined} required={needed} {...props} />
              )}
            </label>
          );
        })}
      </div>
    </Dialog>
  );
}

export function DeleteRowDialog({ rowKey, title, onDelete, onClose }) {
  const { error, busy, onSubmit } = useSubmit(onDelete);
  return (
    <Dialog
      title="Delete this row?"
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={onSubmit}
      submit={<button type="submit" className="btn-primary db-danger" disabled={busy}>{busy ? 'Deleting...' : 'Delete row'}</button>}
    >
      <p>
        <strong>{title}: {Object.values(rowKey).join(' · ')}</strong> will be deleted. Related rows in other tables are not
        deleted. A copy of this row stays in the Activity log.
      </p>
    </Dialog>
  );
}
