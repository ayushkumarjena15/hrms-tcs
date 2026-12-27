import React, { useState } from 'react';
import { X, CalendarPlus, Send, ShieldCheck } from 'lucide-react';
import { getTodayYmd } from '../../utils/attendanceCalendar';

const FALLBACK_LEAVE_TYPES = [
  'Casual Leave',
  'Paternity / Special Leave',
  'Sick Leave',
  'Other',
];

export function ApplyLeaveModal({
  open = true,
  leaveBalances = [],
  personaName = '',
  onSubmit,
  onClose,
}) {
  const [type, setType] = useState(leaveBalances[0]?.type || 'Casual Leave');
  const [otherSpecify, setOtherSpecify] = useState('');
  const [from, setFrom] = useState(getTodayYmd);
  const [to, setTo] = useState(getTodayYmd);
  const [reason, setReason] = useState('');

  if (!open) return null;

  const leaveOptions = [
    ...leaveBalances,
    ...FALLBACK_LEAVE_TYPES
      .filter((t) => !leaveBalances.some((lb) => lb.type.toLowerCase() === t.toLowerCase()))
      .map((t, idx) => ({ id: `extra-${idx}`, type: t, total: 0, used: 0, carryForward: 0 })),
  ];

  const days = Math.max(
    1,
    Math.round((new Date(to) - new Date(from)) / (1000 * 60 * 60 * 24)) + 1 || 1
  );

  const approverChain =
    type === 'Paternity / Special Leave' ||
    type === 'Other' ||
    days >= 3
      ? 'Reporting Manager → HR Admin'
      : 'Reporting Manager';

  const handleSubmit = (e) => {
    e.preventDefault();
    const submittedType =
      type === 'Other' && otherSpecify.trim() ? `Other (${otherSpecify.trim()})` : type;
    onSubmit({
      employee: personaName,
      type: submittedType,
      from,
      to,
      days,
      reason: reason.trim() || 'Personal time off',
      approverChain,
    });
    setOtherSpecify('');
    setReason('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <CalendarPlus size={18} className="txt-blue" />
            <h3>Apply for Leave</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Leave Category
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {leaveOptions.map((lv) => (
                <option key={lv.id} value={lv.type}>
                  {lv.type}
                  {Number(lv.total) > 0
                    ? ` (${(Number(lv.total) + Number(lv.carryForward || 0) - Number(lv.used)).toFixed(1)}d left)`
                    : ''}
                </option>
              ))}
            </select>
          </label>

          {type === 'Other' && (
            <label>
              Specify Leave Type (Optional)
              <input
                type="text"
                placeholder="e.g., Bereavement, Marriage, Comp-Off, Study Leave..."
                value={otherSpecify}
                onChange={(e) => setOtherSpecify(e.target.value)}
              />
            </label>
          )}

          <div className="form-grid-2">
            <label>
              From Date
              <input type="date" value={from} onChange={(e) => {
                  setFrom(e.target.value);
                  if (e.target.value > to) setTo(e.target.value);
                }} required />
            </label>
            <label>
              To Date
              <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} required />
            </label>
          </div>

          <div className="approver-chain-box">
            <ShieldCheck size={15} className="txt-blue" />
            <div>
              <strong>Who will approve ({days} Day{days > 1 ? 's' : ''}):</strong>
              <div className="muted-xs">{approverChain}</div>
            </div>
          </div>

          <label>
            Reason
            <textarea
              rows={3}
              placeholder="Briefly explain your leave request..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Submit Leave Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function RaiseRequestModal({ initialCategory = '', onSubmit, onClose }) {
  const [category, setCategory] = useState(initialCategory);
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [priority, setPriority] = useState('Normal');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim()) return;
    onSubmit({ category, subject: subject.trim(), details: details.trim(), priority });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <Send size={18} className="txt-blue" />
            <h3>Raise HR / Grievance / IT Request</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-grid-2">
            <label>
              Request Category
              <select value={category} onChange={(e) => setCategory(e.target.value)} required>
                <option value="" disabled>-- select --</option>
                <option value="Grievance">Grievance (Confidential)</option>
                <option value="Laptop / IT Asset">Laptop / IT Asset Support</option>
                <option value="ID Card Replacement">ID Card / Access Badge</option>
                <option value="Address Proof Letter">Address Proof Letter</option>
                <option value="Payroll Query">Payroll / Tax Query</option>
                <option value="Attendance Regularization">Attendance Regularization</option>
              </select>
            </label>
            <label>
              Priority
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option>Normal</option>
                <option>High</option>
                <option>Urgent</option>
              </select>
            </label>
          </div>
          {category && (
            <p className="muted-sm">
              {category === 'Grievance'
                ? 'This goes only to your reporting manager. If you have none, it goes to HR Admin.'
                : 'Your reporting manager or HR Admin will help you with this.'}
            </p>
          )}

          <label>
            Subject
            <input
              type="text"
              placeholder="e.g., Laptop charger replacement or Shift cab grievance"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
          </label>

          <label>
            Detailed Description
            <textarea
              rows={3}
              placeholder="Provide asset tag, grievance context, or badge details..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
