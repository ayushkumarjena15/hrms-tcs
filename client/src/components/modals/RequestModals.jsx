import React, { useState } from 'react';
import { X, CalendarPlus, Send } from 'lucide-react';

export function ApplyLeaveModal({ open, onClose, leaveBalances, onSubmit }) {
  const [type, setType] = useState('Casual Leave');
  const [from, setFrom] = useState('2026-11-18');
  const [to, setTo] = useState('2026-11-19');
  const [reason, setReason] = useState('');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const d1 = new Date(from);
    const d2 = new Date(to);
    const days = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1);
    onSubmit({ type, from, to, days, reason: reason || 'Personal time off' });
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
            Leave Type
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {leaveBalances.map((lv) => (
                <option key={lv.id} value={lv.type}>
                  {lv.type} ({(lv.total - lv.used).toFixed(1)} days available)
                </option>
              ))}
            </select>
          </label>
          <div className="form-grid-2">
            <label>
              From Date
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} required />
            </label>
            <label>
              To Date
              <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} required />
            </label>
          </div>
          <label>
            Reason
            <textarea
              rows="3"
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

export function RaiseRequestModal({ open, onClose, onSubmit }) {
  const [category, setCategory] = useState('Address Proof Letter');
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState('Normal');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ category, subject, priority });
    setSubject('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <Send size={18} className="txt-blue" />
            <h3>Raise HR / IT Request</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Request Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>Address Proof Letter</option>
              <option>Asset / IT</option>
              <option>Payroll Query</option>
              <option>Attendance Regularization</option>
              <option>ID Card Replacement</option>
            </select>
          </label>
          <label>
            Subject / Details
            <input
              type="text"
              placeholder="e.g., Requesting employment verification letter for visa"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
          </label>
          <label>
            Priority
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option>Normal</option>
              <option>High</option>
              <option>Urgent</option>
            </select>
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
