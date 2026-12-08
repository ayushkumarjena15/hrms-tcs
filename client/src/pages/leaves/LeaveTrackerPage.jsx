import React from 'react';
import { CalendarPlus, CheckCircle2, XCircle } from 'lucide-react';

export function LeaveTrackerView({
  personaKey,
  leaveBalances,
  leaveRequests,
  onOpenApplyLeave,
  onUpdateLeaveStatus,
}) {
  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Leave Tracker</h2>
          <p>View available balances, apply for leave, and track approval status.</p>
        </div>
        <button type="button" className="btn-primary" onClick={onOpenApplyLeave}>
          <CalendarPlus size={15} /> Apply for Leave
        </button>
      </div>

      <div className="four-col-grid">
        {leaveBalances.map((lv) => (
          <div key={lv.id} className="hrms-card">
            <div className="leave-bar-top">
              <strong>{lv.type}</strong>
              <span className="pill-green">{(lv.total - lv.used).toFixed(1)} Left</span>
            </div>
            <div className="big-stat">
              {lv.used.toFixed(1)} <span className="muted">/ {lv.total.toFixed(1)} Days</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${Math.min(100, (lv.used / lv.total) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="hrms-card">
        <div className="card-head">
          <h3>Leave Requests History</h3>
          {personaKey === 'admin' && <span className="pill-blue-soft">HR Admin Approval Enabled</span>}
        </div>
        <table className="hrms-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Employee</th>
              <th>Type</th>
              <th>Duration</th>
              <th>Days</th>
              <th>Reason</th>
              <th>Status</th>
              {personaKey === 'admin' && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {leaveRequests.length === 0 ? (
              <tr>
                <td colSpan={personaKey === 'admin' ? 8 : 7}>
                  <div className="admin-empty-box">No leave requests submitted yet.</div>
                </td>
              </tr>
            ) : (
              leaveRequests.map((req) => (
              <tr key={req.id}>
                <td><strong>{req.id}</strong></td>
                <td>{req.employee}</td>
                <td>{req.type}</td>
                <td>{req.from} → {req.to}</td>
                <td>{req.days}</td>
                <td>{req.reason}</td>
                <td>
                  <span className={`pill-${req.status === 'Approved' ? 'green' : req.status === 'Rejected' ? 'red' : 'amber'}`}>
                    {req.status}
                  </span>
                </td>
                {personaKey === 'admin' && (
                  <td>
                    {req.status === 'Pending' ? (
                      <div className="action-inline">
                        <button
                          type="button"
                          className="icon-approve"
                          onClick={() => onUpdateLeaveStatus(req.id, 'Approved')}
                          title="Approve"
                        >
                          <CheckCircle2 size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-reject"
                          onClick={() => onUpdateLeaveStatus(req.id, 'Rejected')}
                          title="Reject"
                        >
                          <XCircle size={16} />
                        </button>
                      </div>
                    ) : (
                      <span className="muted">Completed</span>
                    )}
                  </td>
                )}
              </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
