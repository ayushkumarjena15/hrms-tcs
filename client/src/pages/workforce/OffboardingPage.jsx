import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  LogOut,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { OFFBOARDING_PROCESS_STEPS } from '../../data/mockHrmsData';

export default function OffboardingPage({
  personaKey = 'employee',
  personaName = 'Ayush Kumar Jena',
  currentEmployeeId = 'EMP1001',
  offboardingRequests = [],
  onCreateOffboarding,
  onApproveOffboarding,
  onToggleChecklist,
}) {
  const [showResignForm, setShowResignForm] = useState(false);
  const [resignForm, setResignForm] = useState({
    lastWorkingDay: '15 Feb 2027',
    noticeDays: 60,
    reason: 'Career transition / higher studies',
    handoverNotes: 'Codebase documentation and sprint KT scheduled with peer team.',
  });
  const [approvalNotes, setApprovalNotes] = useState({});

  const canActOnLevel = (levelRoleKey) =>
    personaKey === 'super_admin' ||
    personaKey === 'admin' ||
    personaKey === levelRoleKey;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!resignForm.reason.trim()) return;
    onCreateOffboarding?.({
      employeeId: currentEmployeeId,
      employeeName: personaName,
      ...resignForm,
    });
    setShowResignForm(false);
  };

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Offboarding &amp; Resignation — 4-Level Approval Process</h2>
          <p>
            Step-by-step post-resignation exit journey across L1 Manager &rarr; L2 Operations Admin &rarr; L3 HR Admin &rarr; L4 Super Admin / Finance.
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setShowResignForm((v) => !v)}
        >
          <LogOut size={15} /> Submit Resignation Request
        </button>
      </div>

      {/* Clear 5-Step Process & 4-Level Approval Explainer */}
      <div className="hrms-card">
        <div className="card-head">
          <h3>
            <ClipboardList size={16} className="txt-blue" /> Post-Resignation Process &amp; Required 4 Levels of Approval
          </h3>
          <span className="pill-purple">4 Sequential Approval Levels Required</span>
        </div>
        <div className="offboarding-steps-row">
          {OFFBOARDING_PROCESS_STEPS.map((st) => (
            <div key={st.step} className="off-step-card">
              <div className="off-step-num">Step {st.step} · {st.owner}</div>
              <strong>{st.title}</strong>
              <p>{st.detail}</p>
              <span className="pill-slate">SLA: {st.sla}</span>
            </div>
          ))}
        </div>
      </div>

      {showResignForm && (
        <form className="hrms-card inline-admin-form" onSubmit={handleSubmit}>
          <div className="card-head">
            <h3>Submit Formal Resignation ({personaName} · {currentEmployeeId})</h3>
          </div>
          <div className="form-3col">
            <label>
              Proposed Last Working Day
              <input
                type="text"
                value={resignForm.lastWorkingDay}
                onChange={(e) => setResignForm({ ...resignForm, lastWorkingDay: e.target.value })}
                required
              />
            </label>
            <label>
              Notice Period (Days)
              <input
                type="number"
                value={resignForm.noticeDays}
                onChange={(e) => setResignForm({ ...resignForm, noticeDays: Number(e.target.value) })}
              />
            </label>
            <label>
              Primary Reason
              <input
                type="text"
                value={resignForm.reason}
                onChange={(e) => setResignForm({ ...resignForm, reason: e.target.value })}
                required
              />
            </label>
          </div>
          <label>
            Knowledge Transfer &amp; Handover Summary
            <textarea
              rows={2}
              value={resignForm.handoverNotes}
              onChange={(e) => setResignForm({ ...resignForm, handoverNotes: e.target.value })}
            />
          </label>
          <div className="inline-form-actions">
            <button type="button" className="btn-outline btn-xs" onClick={() => setShowResignForm(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary btn-xs-pad">
              Initiate 4-Level Exit Workflow
            </button>
          </div>
        </form>
      )}

      {/* Active Resignations */}
      {offboardingRequests.map((req) => (
        <div key={req.id} className="hrms-card offboarding-req-card">
          <div className="card-head">
            <div>
              <h3>
                {req.employeeName} ({req.employeeId}) — {req.id}
              </h3>
              <span className="muted-xs">
                Resigned: {req.resignationDate} · Proposed LWD: {req.lastWorkingDay} ({req.noticeDays}d Notice) · Reason: {req.reason}
              </span>
            </div>
            <span
              className={
                req.status === 'Approved for Relieving'
                  ? 'pill-green'
                  : req.status.includes('Rejected')
                  ? 'pill-red'
                  : 'pill-amber'
              }
            >
              {req.status}
            </span>
          </div>

          <p className="muted-sm" style={{ marginBottom: 12 }}>
            <strong>Handover Plan:</strong> {req.handoverNotes || 'Pending handover documentation'}
          </p>

          {/* 4-Level Approval Chain */}
          <div className="approval-levels-grid">
            {(req.approvals || []).map((lvl) => {
              const allowed = canActOnLevel(lvl.roleKey) && lvl.status === 'Pending';
              return (
                <div key={lvl.level} className={`approval-level-card status-${lvl.status.toLowerCase()}`}>
                  <div className="approval-lvl-head">
                    <strong>{lvl.title}</strong>
                    <span
                      className={
                        lvl.status === 'Approved'
                          ? 'pill-green'
                          : lvl.status === 'Rejected'
                          ? 'pill-red'
                          : 'pill-amber'
                      }
                    >
                      {lvl.status}
                    </span>
                  </div>
                  <div className="muted-xs">Assigned: {lvl.approver}</div>
                  {lvl.note && <div className="approval-note">Note: {lvl.note}</div>}

                  {allowed && (
                    <div className="approval-action-box">
                      <input
                        type="text"
                        placeholder="Optional clearance note..."
                        value={approvalNotes[`${req.id}-${lvl.level}`] || ''}
                        onChange={(e) =>
                          setApprovalNotes({ ...approvalNotes, [`${req.id}-${lvl.level}`]: e.target.value })
                        }
                      />
                      <div className="action-btn-group">
                        <button
                          type="button"
                          className="btn-xs btn-approve"
                          onClick={() =>
                            onApproveOffboarding?.(req.id, {
                              level: lvl.level,
                              decision: 'Approved',
                              note: approvalNotes[`${req.id}-${lvl.level}`] || 'Cleared',
                            })
                          }
                        >
                          <CheckCircle2 size={12} /> Approve L{lvl.level}
                        </button>
                        <button
                          type="button"
                          className="btn-xs btn-reject"
                          onClick={() =>
                            onApproveOffboarding?.(req.id, {
                              level: lvl.level,
                              decision: 'Rejected',
                              note: approvalNotes[`${req.id}-${lvl.level}`] || 'Returned for action',
                            })
                          }
                        >
                          <XCircle size={12} /> Reject
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Exit Clearance Checklist */}
          <div className="off-checklist-box">
            <strong><ShieldCheck size={14} /> Exit Clearance Checklist</strong>
            <div className="off-checklist-items">
              {(req.checklist || []).map((item) => (
                <label key={item.id} className="off-check-item">
                  <input
                    type="checkbox"
                    checked={Boolean(item.done)}
                    onChange={() => onToggleChecklist?.(req.id, item.id)}
                  />
                  <span className={item.done ? 'txt-line-through' : ''}>{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
