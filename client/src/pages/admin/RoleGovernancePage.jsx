import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Crown,
  Laptop,
  RefreshCw,
  Settings2,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { ROLE_META } from '../../data/demoAccounts';

export default function RoleGovernancePage({
  personaKey = 'super_admin',
  users = [],
  onUpdateUserRole,
  employees = [],
  leaveRequests = [],
  reimbursements = [],
  regularizations = [],
  hrRequests = [],
  onboardingRecords = [],
  offboardingRequests = [],
  onUpdateLeaveStatus,
  onUpdateReimbursementStatus,
  onUpdateRegularizationStatus,
  onResolveHrRequest,
  onApproveOffboarding,
  onNavigate,
  onResetPortalData,
  dbStatus,
}) {
  const [selectedRoleTab, setSelectedRoleTab] = useState(personaKey);

  const meta = ROLE_META[selectedRoleTab] || ROLE_META.super_admin;

  const pendingLeaves = leaveRequests.filter((l) => l.status === 'Pending');
  const pendingReimbs = reimbursements.filter((r) => r.status === 'Pending');
  const pendingRegs = regularizations.filter((r) => r.status === 'Pending');
  const openAssets = hrRequests.filter((h) => h.category.includes('Laptop') || h.category.includes('ID Card'));
  const grievances = hrRequests.filter((h) => h.category.includes('Grievance') || h.category.includes('Address'));

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Multi-Role Governance Center — {meta.label}</h2>
          <p>{meta.description}</p>
        </div>
        <div className="subtab-bar">
          {Object.values(ROLE_META).map((rm) => (
            <button
              key={rm.key}
              type="button"
              className={selectedRoleTab === rm.key ? 'subtab-btn active' : 'subtab-btn'}
              onClick={() => setSelectedRoleTab(rm.key)}
            >
              {rm.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* 1. SUPER ADMIN PAGE */}
      {selectedRoleTab === 'super_admin' && (
        <div className="role-stack">
          <div className="admin-kpi-grid">
            <div className="hrms-card admin-kpi">
              <span>Total Users &amp; RBAC Accounts</span>
              <strong>{users.length}</strong>
            </div>
            <div className="hrms-card admin-kpi">
              <span>Active Employees &amp; Workers</span>
              <strong>{employees.length}</strong>
            </div>
            <div className="hrms-card admin-kpi">
              <span>Pending Exit Approvals</span>
              <strong>{offboardingRequests.filter((o) => !o.status.includes('Approved')).length}</strong>
            </div>
            <div className="hrms-card admin-kpi">
              <span>Storage Provider</span>
              <strong style={{ fontSize: '0.95rem' }}>{dbStatus?.provider || 'SQLite'}</strong>
            </div>
          </div>

          <div className="hrms-card">
            <div className="card-head">
              <h3><Crown size={16} className="txt-amber" /> Super Admin User &amp; Role Assignment Control</h3>
              <button type="button" className="btn-outline btn-xs" onClick={onResetPortalData}>
                <RefreshCw size={13} /> Reset &amp; Reseed Demo DB
              </button>
            </div>
            <div className="table-scroll-wrap">
              <table className="hrms-table">
              <thead>
                <tr>
                  <th>Emp ID</th>
                  <th>Name &amp; Email</th>
                  <th>Department</th>
                  <th>Assigned Role</th>
                  <th>Change Role (DB Persisted)</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.employeeId}</strong></td>
                    <td>
                      <strong>{u.name}</strong>
                      <div className="muted-xs">{u.email}</div>
                    </td>
                    <td>{u.department}</td>
                    <td><span className={ROLE_META[u.role]?.badgeClass || 'pill-blue-soft'}>{u.role}</span></td>
                    <td>
                      <select
                        value={u.role}
                        onChange={(e) => onUpdateUserRole?.(u.id, { role: e.target.value })}
                        className="city-select"
                      >
                        {Object.values(ROLE_META).map((rm) => (
                          <option key={rm.key} value={rm.key}>{rm.label}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. COMPANY ADMIN PAGE */}
      {selectedRoleTab === 'admin' && (
        <div className="role-cards-grid">
          <div className="hrms-card">
            <div className="card-head">
              <h3><Building2 size={16} className="txt-blue" /> Company Policy &amp; Attendance Config</h3>
            </div>
            <p className="muted-sm">Configure company-wide leave accrual clauses, location holidays, proxy leaves, and enable/disable attendance regularization.</p>
            <div className="role-action-links">
              <button type="button" className="btn-primary btn-xs-pad" onClick={() => onNavigate('attendance')}>Open Attendance Command Engine</button>
              <button type="button" className="btn-outline btn-xs-pad" onClick={() => onNavigate('leaves')}>Manage Leave Rules &amp; Holidays</button>
            </div>
          </div>
          <div className="hrms-card">
            <div className="card-head">
              <h3>Company Notice Board &amp; Policies</h3>
            </div>
            <p className="muted-sm">Publish announcements, manage view-only policy PDFs, and audit employee policy acknowledgements.</p>
            <div className="role-action-links">
              <button type="button" className="btn-primary btn-xs-pad" onClick={() => onNavigate('policies')}>Open Policies &amp; Notices</button>
              <button type="button" className="btn-outline btn-xs-pad" onClick={() => onNavigate('employees')}>Open Staff Directory</button>
            </div>
          </div>
        </div>
      )}

      {/* 3. OPERATIONS ADMIN PAGE */}
      {selectedRoleTab === 'ops_admin' && (
        <div className="role-stack">
          <div className="hrms-card">
            <div className="card-head">
              <h3><Laptop size={16} className="txt-blue" /> Operations Admin — Laptop, IT Asset &amp; Access Card Queue</h3>
            </div>
            <div className="table-scroll-wrap">
              <table className="hrms-table">
              <thead>
                <tr><th>ID</th><th>Category</th><th>Subject</th><th>Priority</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {openAssets.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.id}</strong></td>
                    <td><span className="pill-amber">{r.category}</span></td>
                    <td>{r.subject}</td>
                    <td>{r.priority}</td>
                    <td><span className={r.status === 'Resolved' ? 'pill-green' : 'pill-amber'}>{r.status}</span></td>
                    <td>
                      {r.status !== 'Resolved' && (
                        <button type="button" className="btn-xs btn-approve" onClick={() => onResolveHrRequest?.(r.id, 'Resolved')}>
                          Mark Issued / Resolved
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>

          <div className="hrms-card">
            <div className="card-head">
              <h3>L2 Exit Asset Recovery Approvals</h3>
              <button type="button" className="card-link" onClick={() => onNavigate('offboarding')}>Full Exit Workflow</button>
            </div>
            {offboardingRequests.map((off) => (
              <div key={off.id} className="mgr-queue-row">
                <div>
                  <strong>{off.employeeName} ({off.employeeId})</strong>
                  <span>Status: {off.status} · LWD: {off.lastWorkingDay}</span>
                </div>
                <button
                  type="button"
                  className="btn-xs btn-approve"
                  onClick={() => onApproveOffboarding?.(off.id, { level: 2, decision: 'Approved', note: 'Assets & badge recovered (Ops)' })}
                >
                  Clear L2 Assets
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. HR ADMIN PAGE */}
      {selectedRoleTab === 'hr_admin' && (
        <div className="role-stack">
          <div className="hrms-card">
            <div className="card-head">
              <h3><Users size={16} className="txt-green" /> HR Admin — Onboarding Pipeline ({onboardingRecords.length}) &amp; Grievances</h3>
              <button type="button" className="card-link" onClick={() => onNavigate('onboarding')}>Open Full Onboarding Console</button>
            </div>
            {onboardingRecords.map((rec) => (
              <div key={rec.id} className="mgr-queue-row">
                <div>
                  <strong>{rec.employeeName} · {rec.designation}</strong>
                  <span>UAN: {rec.uanNumber || 'Pending'} · Sign: {rec.digitalSigned ? 'Done' : 'Pending'} · Docs: {rec.documentsUploaded ? 'Uploaded' : 'Pending'}</span>
                </div>
                <span className={rec.status === 'Completed' ? 'pill-green' : 'pill-amber'}>{rec.status}</span>
              </div>
            ))}
          </div>

          <div className="hrms-card">
            <div className="card-head">
              <h3>Confidential Grievances &amp; Letter Requests</h3>
            </div>
            {grievances.map((g) => (
              <div key={g.id} className="mgr-queue-row">
                <div>
                  <strong>{g.id} · {g.subject}</strong>
                  <span>{g.category} · {g.details}</span>
                </div>
                {g.status !== 'Resolved' ? (
                  <button type="button" className="btn-xs btn-approve" onClick={() => onResolveHrRequest?.(g.id, 'Resolved')}>
                    Resolve Grievance
                  </button>
                ) : (
                  <span className="pill-green">Resolved</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. MANAGER ACCEPT / REJECT QUEUE */}
      {selectedRoleTab === 'manager' && (
        <div className="role-stack">
          <div className="hrms-card">
            <div className="card-head">
              <h3><UserCheck size={16} className="txt-blue" /> Reporting Manager — Pending Leave Approvals ({pendingLeaves.length})</h3>
            </div>
            {pendingLeaves.length === 0 ? (
              <div className="admin-empty-box">No pending team leave approvals!</div>
            ) : (
              pendingLeaves.map((lv) => (
                <div key={lv.id} className="mgr-queue-row">
                  <div>
                    <strong>{lv.employee} · {lv.type} ({lv.days}d)</strong>
                    <span>{lv.from} &rarr; {lv.to} · {lv.reason}</span>
                  </div>
                  <div className="action-btn-group">
                    <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateLeaveStatus?.(lv.id, 'Approved')}>
                      <CheckCircle2 size={13} /> Accept
                    </button>
                    <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateLeaveStatus?.(lv.id, 'Rejected')}>
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hrms-card">
            <div className="card-head">
              <h3>Pending Travel Claims ({pendingReimbs.length}) &amp; Attendance Regularizations ({pendingRegs.length})</h3>
            </div>
            {pendingReimbs.map((rm) => (
              <div key={rm.id} className="mgr-queue-row">
                <div>
                  <strong>{rm.title} ({rm.category})</strong>
                  <span>Purpose: {rm.purpose || 'Business Claim'} · ₹{Number(rm.amount).toLocaleString('en-IN')}</span>
                </div>
                <div className="action-btn-group">
                  <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateReimbursementStatus?.(rm.id, 'Approved')}>Accept</button>
                  <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateReimbursementStatus?.(rm.id, 'Rejected')}>Reject</button>
                </div>
              </div>
            ))}
            {pendingRegs.map((rg) => (
              <div key={rg.id} className="mgr-queue-row">
                <div>
                  <strong>Regularization {rg.id} · {rg.summary}</strong>
                  <span>{rg.session} · {rg.reason}</span>
                </div>
                <div className="action-btn-group">
                  <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateRegularizationStatus?.(rg.id, 'Approved')}>Accept</button>
                  <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateRegularizationStatus?.(rg.id, 'Rejected')}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. EMPLOYEE SELF-SERVICE SUMMARY */}
      {selectedRoleTab === 'employee' && (
        <div className="hrms-card">
          <div className="card-head">
            <h3><ShieldCheck size={16} className="txt-blue" /> Employee Self-Service (ESS)</h3>
          </div>
          <p className="muted-sm">
            Employees have self-service access to their Digital Mobile ID, 3-month Attendance Overview, Leave Tracker, Unified Payroll (View-Only), Reimbursements, Grievances/IT tickets, Help Desk AI Chatbot, and 4-Level Resignation Offboarding.
          </p>
          <div className="role-action-links" style={{ marginTop: 12 }}>
            <button type="button" className="btn-primary btn-xs-pad" onClick={() => onNavigate('home')}>Go to Employee Home</button>
            <button type="button" className="btn-outline btn-xs-pad" onClick={() => onNavigate('payroll')}>Open Unified Payroll</button>
            <button type="button" className="btn-outline btn-xs-pad" onClick={() => onNavigate('offboarding')}>Open Exit / Offboarding</button>
          </div>
        </div>
      )}
    </div>
  );
}
