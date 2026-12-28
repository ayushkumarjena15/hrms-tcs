import React, { useState } from 'react';
import { CheckCircle2, Pencil, Trash2, Undo2, XCircle } from 'lucide-react';
import DecisionNote from '../../components/common/DecisionNote';

const shortDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/** Leave requests. Buttons appear only for the actions that are passed in. */
export default function LeaveRequestsTable({ requests, currentEmployeeId, onWithdraw, onDecide, onEdit, onDelete }) {
  const [withdrawingId, setWithdrawingId] = useState('');
  const hasActions = Boolean(onDecide || onEdit || onDelete);
  const canEdit = (r) => r.employeeId !== currentEmployeeId && /^(Pending|Approved)/.test(r.status);
  if (requests.length === 0) return <div className="admin-empty-box">No leave requests yet.</div>;

  return (
    <div className="table-scroll-wrap">
      <table className="hrms-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Employee</th>
            <th>Leave Category</th>
            <th>Dates</th>
            <th>Days</th>
            <th>Who Will Approve</th>
            <th>Reason</th>
            <th>Status</th>
            {hasActions && <th>Admin / Manager Action</th>}
          </tr>
        </thead>
        <tbody>
          {requests.map((req) => (
            <tr key={req.id}>
              <td>
                <strong>{req.id}</strong>
                {req.isProxy && <span className="pill-purple" style={{ marginLeft: 6 }}>Proxy</span>}
              </td>
              <td>{req.employee}</td>
              <td>{req.type}</td>
              <td>{req.from} &rarr; {req.to}</td>
              <td>{req.days}</td>
              <td><span className="muted-xs">{req.approverChain || 'L1 Manager → L2 HR Admin'}</span></td>
              <td>{req.reason}</td>
              <td>
                <span
                  className={
                    String(req.status).includes('Approved')
                      ? 'pill-green'
                      : req.status === 'Rejected'
                      ? 'pill-red'
                      : req.status === 'Withdrawn'
                      ? 'pill-slate'
                      : 'pill-amber'
                  }
                >
                  {req.status}
                </span>
                <DecisionNote item={req} />
                {req.editedBy && <div className="muted-xs">Changed by {req.editedBy} · {shortDate(req.editedAt)}</div>}
                {req.status === 'Pending' && req.employeeId === currentEmployeeId && (
                  <div className="action-btn-group leave-withdraw">
                    {withdrawingId === req.id ? (
                      <>
                        <button
                          type="button"
                          className="btn-xs btn-reject"
                          onClick={() => {
                            setWithdrawingId('');
                            onWithdraw(req.id);
                          }}
                        >
                          Yes, withdraw
                        </button>
                        <button type="button" className="btn-outline btn-xs" onClick={() => setWithdrawingId('')}>
                          Keep it
                        </button>
                      </>
                    ) : (
                      <button type="button" className="btn-outline btn-xs" onClick={() => setWithdrawingId(req.id)}>
                        <Undo2 size={12} /> Withdraw
                      </button>
                    )}
                  </div>
                )}
              </td>
              {hasActions && (
                <td>
                  <div className="action-btn-group">
                    {onDecide && req.status === 'Pending' && req.employeeId !== currentEmployeeId && (
                      <>
                        <button
                          type="button"
                          className="btn-xs btn-approve"
                          onClick={() => onDecide(req.id, 'Approved')}
                        >
                          <CheckCircle2 size={13} /> Accept
                        </button>
                        <button
                          type="button"
                          className="btn-xs btn-reject"
                          onClick={() => onDecide(req.id, 'Rejected')}
                        >
                          <XCircle size={13} /> Reject
                        </button>
                      </>
                    )}
                    {onEdit && canEdit(req) && (
                      <button type="button" className="btn-outline btn-xs" onClick={() => onEdit(req)}>
                        <Pencil size={12} /> Edit
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        className="btn-outline btn-xs btn-danger-ghost"
                        onClick={() => onDelete(req.id)}
                        title="Delete leave request (Admin Only)"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
