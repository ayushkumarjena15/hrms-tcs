import React from 'react';
import { Send, CheckCircle2 } from 'lucide-react';

export function RequestsAndHelpdeskView({
  personaKey,
  hrRequests,
  onOpenRaiseRequest,
  onResolveHrRequest,
  mode = 'requests',
}) {
  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>
            {personaKey === 'admin'
              ? 'HR Requests & Support Queue'
              : mode === 'helpdesk'
                ? 'HR & IT Helpdesk'
                : 'HR Requests & Submissions'}
          </h2>
          <p>
            {personaKey === 'admin'
              ? 'Resolve open employee requests, verification letters, and IT tickets.'
              : 'Track open requests, verification letters, and IT support tickets.'}
          </p>
        </div>
        {personaKey !== 'admin' && (
          <button type="button" className="btn-primary" onClick={onOpenRaiseRequest}>
            <Send size={14} /> Raise New Request
          </button>
        )}
      </div>
      <div className="hrms-card">
        <table className="hrms-table">
          <thead>
            <tr>
              <th>Ticket ID</th>
              <th>Category</th>
              <th>Subject</th>
              <th>Priority</th>
              <th>Created</th>
              <th>Status</th>
              {personaKey === 'admin' && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {hrRequests.length === 0 ? (
              <tr>
                <td colSpan={personaKey === 'admin' ? 7 : 6}>
                  <div className="admin-empty-box">No HR requests or support tickets yet.</div>
                </td>
              </tr>
            ) : (
              hrRequests.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.id}</strong></td>
                <td>{r.category}</td>
                <td>{r.subject}</td>
                <td>{r.priority}</td>
                <td>{r.createdAt}</td>
                <td>
                  <span className={r.status === 'Resolved' ? 'pill-green' : 'pill-amber'}>{r.status}</span>
                </td>
                {personaKey === 'admin' && (
                  <td>
                    {r.status !== 'Resolved' ? (
                      <button type="button" className="btn-approve-sm" onClick={() => onResolveHrRequest(r.id)}>
                        <CheckCircle2 size={14} /> Mark Resolved
                      </button>
                    ) : (
                      <span className="muted">Resolved</span>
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
