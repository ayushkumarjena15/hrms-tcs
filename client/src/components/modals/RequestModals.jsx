import React, { useState } from 'react';
import { X, CalendarPlus, Send, ShieldCheck } from 'lucide-react';

export function ApplyLeaveModal({ leaveBalances = [], personaName = 'Ayush Kumar Jena', onSubmit, onClose }) {
  const [type, setType] = useState(leaveBalances[0]?.type || 'Casual Leave');
  const [from, setFrom] = useState('2026-12-21');
  const [to, setTo] = useState('2026-12-22');
  const [reason, setReason] = useState('');

  const days = Math.max(
    1,
    Math.round((new Date(to) - new Date(from)) / (1000 * 60 * 60 * 24)) + 1 || 1
  );

  const approverChain =
    type === 'Earned Leave' || type === 'Paternity / Special Leave' || days >= 3
      ? 'Arvind Mohanty (L1 Reporting Manager) → Neha Tiwari (L2 HR Admin)'
      : 'Arvind Mohanty (L1 Reporting Manager)';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onSubmit({
      employee: personaName,
      type,
      from,
      to,
      days,
      reason: reason.trim(),
      approverChain,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>
            <CalendarPlus size={18} /> Apply Leave Request
          </h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Leave Category
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {leaveBalances.map((lv) => (
                <option key={lv.id} value={lv.type}>
                  {lv.type} ({(Number(lv.total) + Number(lv.carryForward || 0) - Number(lv.used)).toFixed(1)} left)
                </option>
              ))}
            </select>
          </label>

          <div className="form-2col">
            <label>
              From Date
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} required />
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
              <div className="muted-sm">{approverChain}</div>
            </div>
          </div>

          <label>
            Reason
            <textarea
              rows={3}
              placeholder="Briefly state the reason for leave..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </label>

          <div className="modal-foot">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Submit Leave Application
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function RaiseRequestModal({ initialCategory = 'Grievance', onSubmit, onClose }) {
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
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>
            <Send size={18} /> Raise HR / Grievance / IT Request
          </h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-2col">
            <label>
              Request Category
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Grievance">Grievance (Confidential HR)</option>
                <option value="Laptop / IT Asset">Laptop / IT Asset Support</option>
                <option value="ID Card Replacement">ID Card / Access Badge</option>
                <option value="Address Proof Letter">Address Proof / Bona Fide Letter</option>
                <option value="Payroll Query">Payroll / Tax Query</option>
                <option value="Attendance Regularization">Attendance / Shift Issue</option>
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

          <div className="modal-foot">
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
