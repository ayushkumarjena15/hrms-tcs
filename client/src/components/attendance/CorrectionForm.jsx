import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';

const CORRECTIONS = [
  { session: 'Wrong Punch Correction', label: 'I punched at the wrong time', punchIn: 'optional', punchOut: 'optional' },
  { session: 'Missed Check-In Correction', label: 'I forgot to punch in', punchIn: 'required' },
  { session: 'Missed Check-Out Correction', label: 'I forgot to punch out', punchOut: 'required' },
  { session: 'Full Day (10:00 AM - 06:00 PM)', label: 'I forgot both punches', punchIn: 'required', punchOut: 'required' },
  { session: 'Client Site / On Duty', label: 'I worked at a client site', punchIn: 'required', punchOut: 'required' },
];

function shortDate(ymd) {
  return new Date(ymd).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Opens the calendar or clock at once, not only when the small icon is pressed. Where the browser cannot, typing still works. */
function openPicker(e) {
  try {
    e.currentTarget.showPicker();
  } catch {
    // Not supported here.
  }
}

/** The chosen days as the server expects them, or null while nothing is chosen. */
function pickedDays({ mode, single, multiple, from, to }) {
  if (mode === 'multiple') {
    if (multiple.length === 0) return null;
    return { mode, modeLabel: `Multiple (${multiple.length}d)`, dates: multiple, summary: multiple.map(shortDate).join(', ') };
  }
  if (mode === 'interval') {
    return { mode, modeLabel: 'Date Interval', dates: [from, to], summary: `${shortDate(from)} – ${shortDate(to)}` };
  }
  return { mode, modeLabel: 'Single', dates: [single], summary: shortDate(single) };
}

/** Asks for the right time of a wrong or missed punch. The attendance changes only after the request is accepted. */
export default function CorrectionForm({ picked, onPick, dayOf, today, earliest, config, managerName, onSubmit }) {
  const [type, setType] = useState(CORRECTIONS[0]);
  const [inTime, setInTime] = useState('');
  const [outTime, setOutTime] = useState('');
  const [reason, setReason] = useState('');
  const [newDate, setNewDate] = useState(today);
  const [sending, setSending] = useState(false);

  if (!config.regularizationEnabled) {
    return (
      <div className="reg-disabled-banner">
        <ShieldAlert size={18} />
        <div>
          <strong>Attendance correction is turned off</strong>
          <p>{config.policyNote || 'Your company does not allow it. Please talk to HR Admin.'}</p>
        </div>
      </div>
    );
  }

  if (earliest > today) {
    return <p className="muted-sm">You can correct a punch from your joining date, {shortDate(earliest)}.</p>;
  }

  const days = pickedDays(picked);
  const day = picked.mode === 'single' ? dayOf(picked.single) : null;
  const optional = type.punchIn === 'optional';
  const nothingToSend = !days || (optional && !inTime && !outTime);
  const dateLimits = { type: 'date', min: earliest, max: today, required: true, onClick: openPicker };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (nothingToSend || sending) return;
    setSending(true);
    const saved = await onSubmit({
      ...days,
      session: type.session,
      inTime: type.punchIn ? inTime : '',
      outTime: type.punchOut ? outTime : '',
      reason: reason.trim(),
    });
    setSending(false);
    if (!saved) return;
    setInTime('');
    setOutTime('');
    setReason('');
    onPick({ ...picked, multiple: [] });
  };

  return (
    <form className="modal-form" onSubmit={handleSubmit}>
      <small className="muted-xs">You can choose a date from {shortDate(earliest)} to today.</small>
      {picked.mode === 'single' && (
        <label>
          Date
          <input {...dateLimits} value={picked.single} onChange={(e) => onPick({ ...picked, single: e.target.value })} />
        </label>
      )}

      {picked.mode === 'multiple' && (
        <div>
          <label>
            Dates
            <div className="reg-multi-picker-row">
              <input {...dateLimits} required={false} value={newDate} onChange={(e) => setNewDate(e.target.value)} />
              <button
                type="button"
                className="btn-outline"
                disabled={!newDate || newDate < earliest || newDate > today || picked.multiple.includes(newDate)}
                onClick={() => onPick({ ...picked, multiple: [...picked.multiple, newDate].sort() })}
              >
                + Add
              </button>
            </div>
          </label>
          <div className="reg-date-chips">
            {picked.multiple.map((d) => (
              <span key={d} className="reg-date-chip">
                {shortDate(d)}
                <button
                  type="button"
                  aria-label={`Remove ${shortDate(d)}`}
                  onClick={() => onPick({ ...picked, multiple: picked.multiple.filter((x) => x !== d) })}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {picked.mode === 'interval' && (
        <div className="form-grid-2">
          <label>
            From
            <input {...dateLimits} value={picked.from} onChange={(e) => onPick({ ...picked, from: e.target.value })} />
          </label>
          <label>
            To
            <input {...dateLimits} min={picked.from} value={picked.to} onChange={(e) => onPick({ ...picked, to: e.target.value })} />
          </label>
        </div>
      )}

      {day && (
        <p className="reg-current" aria-live="polite">
          Saved for {shortDate(day.ymd)}: In <strong>{day.inTime}</strong> · Out <strong>{day.outTime}</strong>
        </p>
      )}

      <label>
        What went wrong?
        <select value={type.session} onChange={(e) => setType(CORRECTIONS.find((c) => c.session === e.target.value))}>
          {CORRECTIONS.map((c) => <option key={c.session} value={c.session}>{c.label}</option>)}
        </select>
      </label>

      <div className="form-grid-2">
        {type.punchIn && (
          <label>
            Correct punch-in time
            <input type="time" onClick={openPicker} value={inTime} onChange={(e) => setInTime(e.target.value)} required={type.punchIn === 'required'} />
          </label>
        )}
        {type.punchOut && (
          <label>
            Correct punch-out time
            <input type="time" onClick={openPicker} value={outTime} onChange={(e) => setOutTime(e.target.value)} required={type.punchOut === 'required'} />
          </label>
        )}
      </div>
      {optional && <small className="muted-xs">Fill in only the time that was wrong.</small>}

      <label>
        Reason
        <textarea
          rows={3}
          placeholder="e.g., I pressed Punch Out by mistake at lunch"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
      </label>

      <button type="submit" className="btn-primary" disabled={nothingToSend || sending}>
        {sending ? 'Sending…' : 'Send for approval'}
      </button>
      <small className="muted-xs">
        {config.requireManagerApproval === false
          ? 'Your company corrects the time without an approval.'
          : `${managerName ? `${managerName} (your reporting manager) or HR Admin` : 'HR Admin'} accepts or rejects it. Until then your attendance stays as it is.`}
      </small>
    </form>
  );
}
