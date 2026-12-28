import React, { useState } from 'react';
import { CalendarClock, X } from 'lucide-react';
import { expandDateRange, parseDateToYmd } from '../../utils/attendanceCalendar';

/** HR Admin changes the type, dates or reason of an employee's leave request. */
export default function EditLeaveModal({ request, leaveTypes, onSave, onClose }) {
  const [form, setForm] = useState({
    type: request.type,
    from: parseDateToYmd(request.from),
    to: parseDateToYmd(request.to),
    reason: request.reason,
  });
  const [saving, setSaving] = useState(false);
  const types = [...new Set([request.type, ...leaveTypes])];
  const days = expandDateRange(form.from, form.to).length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const saved = await onSave(request.id, form);
    if (saved) onClose();
    else setSaving(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <CalendarClock size={18} className="txt-blue" />
            <h3>Edit leave of {request.employee}</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Leave Category
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {types.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <div className="form-grid-2">
            <label>
              From Date
              <input
                type="date"
                value={form.from}
                onChange={(e) => setForm({ ...form, from: e.target.value, to: e.target.value > form.to ? e.target.value : form.to })}
                required
              />
            </label>
            <label>
              To Date
              <input
                type="date"
                value={form.to}
                min={form.from}
                onChange={(e) => setForm({ ...form, to: e.target.value })}
                required
              />
            </label>
          </div>
          <label>
            Reason
            <textarea rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required />
          </label>
          <p className="muted-sm">
            {days} day{days === 1 ? '' : 's'} · {request.status}. The employee will see that you changed it.
          </p>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
