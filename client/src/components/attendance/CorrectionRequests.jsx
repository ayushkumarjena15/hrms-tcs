import React from 'react';
import { CheckCircle2, Trash2, XCircle } from 'lucide-react';
import DecisionNote from '../common/DecisionNote';
import { correctionTimes } from '../../utils/attendanceCalendar';

const PILLS = { Approved: 'pill-green', Rejected: 'pill-red' };

/**
 * Attendance correction requests: the ones to decide first, then the person's own and the decided ones.
 * They are a record, so only the sender can delete one, and only while it is waiting.
 */
export default function CorrectionRequests({ requests, currentEmployeeId, managerOf, onDecide, onDelete }) {
  const isOwn = (r) => r.employeeId === currentEmployeeId;
  const canDecide = (r) => Boolean(onDecide) && r.status === 'Pending' && !isOwn(r);
  const sorted = [...requests].sort((a, b) => canDecide(b) - canDecide(a));
  if (requests.length === 0) return null;

  return (
    <div className="reg-history-section">
      <div className="reg-history-head">
        <strong>Correction Requests ({requests.length})</strong>
      </div>
      <div className="reg-history-list">
        {sorted.map((r) => (
          <div key={r.id} className="reg-history-item">
            <div className="reg-history-top">
              <strong>{isOwn(r) ? 'My request' : r.employeeName}</strong>
              <span className={PILLS[r.status] || 'pill-amber'}>{r.status}</span>
            </div>
            <div className="reg-history-dates">{r.summary}</div>
            <div className="reg-history-meta">{correctionTimes(r)}</div>
            <div className="reg-history-meta">Reason: {r.reason}</div>
            {r.status === 'Pending' && !canDecide(r) && (
              <div className="reg-history-meta">
                Waiting for {managerOf(r.employeeId) ? `${managerOf(r.employeeId)} or HR Admin` : 'HR Admin'}
              </div>
            )}
            <DecisionNote item={r} />
            <div className="action-btn-group" style={{ marginTop: 6 }}>
              {canDecide(r) && (
                <>
                  <button type="button" className="btn-xs btn-approve" onClick={() => onDecide(r.id, 'Approved')}>
                    <CheckCircle2 size={12} /> Accept
                  </button>
                  <button type="button" className="btn-xs btn-reject" onClick={() => onDecide(r.id, 'Rejected')}>
                    <XCircle size={12} /> Reject
                  </button>
                </>
              )}
              {onDelete && isOwn(r) && r.status === 'Pending' && (
                <button type="button" className="btn-xs reg-withdraw-btn" onClick={() => onDelete(r.id)}>
                  <Trash2 size={12} /> Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
