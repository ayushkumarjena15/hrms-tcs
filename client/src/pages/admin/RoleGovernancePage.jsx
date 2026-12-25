import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Crown,
  Laptop,
  Megaphone,
  Plus,
  Save,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import DecisionNote from '../../components/common/DecisionNote';
import { correctionTimes } from '../../utils/attendanceCalendar';
import { ROLE_META } from '../../data/roles';
import { COMPANY } from '../../data/company';

export default function RoleGovernancePage({
  personaKey = 'super_admin',
  activeCompany,
  companies = [],
  canSwitchCompany = false,
  onSwitchCompany,
  onCreateCompany,
  onUpdateCompany,
  isSwitchingCompany = false,
  users = [],
  onUpdateUserRole,
  onIssueLogin,
  onSetLoginActive,
  onOpenAddEmployee,
  onOpenPostAnnouncement,
  onOpenAddPolicy,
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
  allowedRoles = [],
  currentUserId,
  currentEmployeeId,
}) {
  const company = activeCompany || COMPANY;
  const [selectedRoleTab, setSelectedRoleTab] = useState(ROLE_META[personaKey] ? personaKey : 'super_admin');
  const [showAddCompany, setShowAddCompany] = useState(false);
  const [newCompany, setNewCompany] = useState({ name: '', code: '', location: '', shift: 'General Shift (10:00 AM – 06:00 PM)' });
  const [companyDraft, setCompanyDraft] = useState({
    name: company.name || '',
    shortName: company.shortName || '',
    legalName: company.legalName || company.name || '',
    shift: company.shift || '',
    location: company.location || '',
    officeAddress: company.officeAddress || '',
    tagline: company.tagline || '',
    website: company.website || '',
  });

  useEffect(() => {
    if (ROLE_META[personaKey]) {
      setSelectedRoleTab(personaKey);
    }
  }, [personaKey]);

  useEffect(() => {
    setCompanyDraft({
      name: company.name || '',
      shortName: company.shortName || '',
      legalName: company.legalName || company.name || '',
      shift: company.shift || '',
      location: company.location || '',
      officeAddress: company.officeAddress || '',
      tagline: company.tagline || '',
      website: company.website || '',
    });
  }, [company.id, company.name, company.shortName, company.legalName, company.shift, company.location, company.officeAddress, company.tagline, company.website]);

  const handleSaveCompanyProfile = async (e) => {
    e.preventDefault();
    if (!company.id || !onUpdateCompany) return;
    await onUpdateCompany(company.id, companyDraft);
  };

  const handleCreateCompanySubmit = async (e) => {
    e.preventDefault();
    if (!newCompany.name.trim()) return;
    await onCreateCompany?.(newCompany);
    setNewCompany({ name: '', code: '', location: '', shift: 'General Shift (10:00 AM – 06:00 PM)' });
    setShowAddCompany(false);
  };

  const meta = ROLE_META[selectedRoleTab] || ROLE_META.super_admin;

  // Nobody decides their own request.
  const waiting = (r) => r.status === 'Pending' && r.employeeId !== currentEmployeeId;
  const pendingLeaves = leaveRequests.filter(waiting);
  const pendingReimbs = reimbursements.filter(waiting);
  const pendingRegs = regularizations.filter(waiting);
  const openAssets = hrRequests.filter((h) => h.category.includes('Laptop') || h.category.includes('ID Card'));
  const grievances = hrRequests.filter((h) => h.category.includes('Grievance') || h.category.includes('Address'));

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Multi-Role Governance Center — {meta.label}</h2>
          <p>{company.name} · {meta.description}</p>
        </div>
        <div className="subtab-bar">
          {allowedRoles.map((role) => ROLE_META[role]).map((rm) => (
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
              <span>Managed Companies</span>
              <strong>{companies.length || 1}</strong>
            </div>
            <div className="hrms-card admin-kpi">
              <span>Active Staff ({company.shortName || company.name})</span>
              <strong>{employees.length}</strong>
            </div>
            <div className="hrms-card admin-kpi">
              <span>RBAC User Accounts</span>
              <strong>{users.length}</strong>
            </div>
            <div className="hrms-card admin-kpi">
              <span>Active Logins</span>
              <strong>{users.filter((u) => u.isActive).length}</strong>
            </div>
          </div>

          {canSwitchCompany && companies.length > 0 && (
            <div className="hrms-card">
              <div className="card-head">
                <h3>
                  <Building2 size={16} className="txt-blue" /> Multi-Company Switcher &amp; Governance ({companies.length})
                </h3>
                {onCreateCompany && (
                  <button
                    type="button"
                    className="btn-primary btn-xs-pad"
                    onClick={() => setShowAddCompany((v) => !v)}
                  >
                    <Plus size={13} /> {showAddCompany ? 'Close Form' : 'Add Company'}
                  </button>
                )}
              </div>

              {showAddCompany && (
                <form className="company-create-form" onSubmit={handleCreateCompanySubmit}>
                  <input
                    type="text"
                    placeholder="Company Name (e.g., Horizon Robotics Pvt Ltd)"
                    value={newCompany.name}
                    onChange={(e) => setNewCompany((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                  <input
                    type="text"
                    placeholder="Code (e.g., HORIZON)"
                    value={newCompany.code}
                    onChange={(e) => setNewCompany((p) => ({ ...p, code: e.target.value }))}
                  />
                  <input
                    type="text"
                    placeholder="City / Location (e.g., Chennai · Pune)"
                    value={newCompany.location}
                    onChange={(e) => setNewCompany((p) => ({ ...p, location: e.target.value }))}
                  />
                  <button type="submit" className="btn-primary btn-xs-pad">Create &amp; Switch</button>
                </form>
              )}

              <div className="company-switch-grid">
                {companies.map((cmp) => {
                  const isCurrent = cmp.id === company.id;
                  return (
                    <div key={cmp.id} className={`company-switch-card ${isCurrent ? 'active' : ''}`}>
                      <div className="company-switch-top">
                        <div>
                          <span className="pill-blue-soft">{cmp.code}</span>
                          <h4>{cmp.name}</h4>
                          <p className="muted-xs">{cmp.location || 'India'}</p>
                        </div>
                        {isCurrent ? (
                          <span className="pill-green">Active</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-outline btn-xs"
                            disabled={isSwitchingCompany}
                            onClick={() => onSwitchCompany?.(cmp.id)}
                          >
                            Switch
                          </button>
                        )}
                      </div>
                      <div className="company-switch-stats">
                        <span>{cmp.employeeCount ?? (isCurrent ? employees.length : 0)} Staff</span>
                        <span>{cmp.shortName || cmp.code}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="hrms-card">
            <div className="card-head">
              <h3>
                <Crown size={16} className="txt-amber" /> User &amp; Role Assignment Control — {company.shortName || company.name}
              </h3>
            </div>
            <div className="table-scroll-wrap">
              <table className="hrms-table">
              <thead>
                <tr>
                  <th>Emp ID</th>
                  <th>Name &amp; Email</th>
                  <th>Department</th>
                  <th>Company Scope</th>
                  <th>Assigned Role</th>
                  <th>Change Role</th>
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
                    <td>
                      <span className={!u.companyId ? 'pill-purple' : 'pill-slate'}>
                        {!u.companyId ? 'Group (All Companies)' : company.shortName || company.code}
                      </span>
                    </td>
                    <td><span className={ROLE_META[u.role]?.badgeClass || 'pill-blue-soft'}>{u.role}</span></td>
                    <td>
                      <select
                        value={u.role}
                        disabled={u.id === currentUserId}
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

      {/* 2. HR ADMIN PAGE */}
      {selectedRoleTab === 'hr_admin' && (
        <div className="role-stack">
          <div className="hrms-card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <strong>Single-Company HR Administration — {company.name}</strong>
              <div className="muted-xs">Manage company settings, staff directory, user access, payroll, leave rules, holidays, notice board &amp; regulations within {company.shortName || company.name}.</div>
            </div>
            <span className="pill-green-soft">{company.code || 'ACTIVE'}</span>
          </div>

          {onUpdateCompany && (
            <div className="hrms-card">
              <div className="card-head">
                <h3><Building2 size={16} className="txt-blue" /> Edit Company Profile, Shift &amp; Settings</h3>
                <span className="pill-blue-soft">{company.code || company.id}</span>
              </div>
              <form className="inline-admin-form" onSubmit={handleSaveCompanyProfile}>
                <div className="form-3col">
                  <label>
                    Company Name
                    <input
                      type="text"
                      value={companyDraft.name}
                      onChange={(e) => setCompanyDraft((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </label>
                  <label>
                    Short Display Name
                    <input
                      type="text"
                      value={companyDraft.shortName}
                      onChange={(e) => setCompanyDraft((p) => ({ ...p, shortName: e.target.value }))}
                      required
                    />
                  </label>
                  <label>
                    Standard Shift Timings
                    <input
                      type="text"
                      value={companyDraft.shift}
                      onChange={(e) => setCompanyDraft((p) => ({ ...p, shift: e.target.value }))}
                    />
                  </label>
                  <label>
                    Cities / Locations
                    <input
                      type="text"
                      value={companyDraft.location}
                      onChange={(e) => setCompanyDraft((p) => ({ ...p, location: e.target.value }))}
                    />
                  </label>
                  <label>
                    Office Address
                    <input
                      type="text"
                      value={companyDraft.officeAddress}
                      onChange={(e) => setCompanyDraft((p) => ({ ...p, officeAddress: e.target.value }))}
                    />
                  </label>
                  <label>
                    Portal Website / Policy URL
                    <input
                      type="text"
                      value={companyDraft.website}
                      onChange={(e) => setCompanyDraft((p) => ({ ...p, website: e.target.value }))}
                    />
                  </label>
                </div>
                <label>
                  Company Tagline
                  <input
                    type="text"
                    value={companyDraft.tagline}
                    onChange={(e) => setCompanyDraft((p) => ({ ...p, tagline: e.target.value }))}
                  />
                </label>
                <div className="inline-form-actions">
                  <button type="submit" className="btn-primary btn-xs-pad">
                    <Save size={13} /> Save {companyDraft.shortName || 'Company'} Settings
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="role-cards-grid">
            <div className="hrms-card">
              <div className="card-head">
                <h3><Building2 size={16} className="txt-blue" /> Leave Rules, Holidays &amp; Regularization</h3>
              </div>
              <p className="muted-sm">Set company leave rules, accrual limits, location holidays, and attendance regularization settings.</p>
              <div className="role-action-links">
                <button type="button" className="btn-primary btn-xs-pad" onClick={() => onNavigate('leaves')}>Manage Leave Rules &amp; Holidays</button>
                <button type="button" className="btn-outline btn-xs-pad" onClick={() => onNavigate('attendance')}>Attendance Rules Engine</button>
              </div>
            </div>
            <div className="hrms-card">
              <div className="card-head">
                <h3><Megaphone size={16} className="txt-blue" /> Notice Board, Rules &amp; Regulations</h3>
              </div>
              <p className="muted-sm">Upload new notice board announcements, publish workplace rules &amp; regulations, and attach policy PDFs.</p>
              <div className="role-action-links">
                {onOpenPostAnnouncement && (
                  <button type="button" className="btn-primary btn-xs-pad" onClick={onOpenPostAnnouncement}>
                    <Plus size={13} /> Upload Notice Board
                  </button>
                )}
                {onOpenAddPolicy && (
                  <button type="button" className="btn-outline btn-xs-pad" onClick={onOpenAddPolicy}>
                    <Plus size={13} /> New Rule / Policy
                  </button>
                )}
                <button type="button" className="btn-outline btn-xs-pad" onClick={() => onNavigate('policies')}>View All Notices &amp; Rules</button>
              </div>
            </div>
            <div className="hrms-card">
              <div className="card-head">
                <h3><Users size={16} className="txt-blue" /> Employees, User Access &amp; Payroll</h3>
              </div>
              <p className="muted-sm">Add or remove employees, manage company user logins &amp; roles, and edit monthly payroll records and tax setups.</p>
              <div className="role-action-links">
                {onOpenAddEmployee && (
                  <button type="button" className="btn-primary btn-xs-pad" onClick={onOpenAddEmployee}>
                    <UserPlus size={13} /> Add Employee
                  </button>
                )}
                <button type="button" className="btn-outline btn-xs-pad" onClick={() => onNavigate('employees')}>Add / Delete Directory</button>
                <button type="button" className="btn-outline btn-xs-pad" onClick={() => onNavigate('payroll')}>
                  <Wallet size={13} /> Payroll Records
                </button>
              </div>
            </div>
          </div>

          <div className="hrms-card">
            <div className="card-head">
              <h3><ShieldCheck size={16} className="txt-blue" /> User Access &amp; Role Control — {company.shortName || company.name} ({users.length})</h3>
              <button type="button" className="card-link" onClick={() => onNavigate('employees')}>Manage Staff Directory</button>
            </div>
            <div className="table-scroll-wrap">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Emp ID</th>
                    <th>Name &amp; Email</th>
                    <th>Department</th>
                    <th>Assigned Role</th>
                    <th>Change Access Role</th>
                    <th>Account Status &amp; Password</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = u.id === currentUserId;
                    const isProtectedAdmin = personaKey !== 'super_admin' && (u.role === 'super_admin' || u.role === 'hr_admin');
                    const matchedEmp = employees.find((e) => e.id === u.employeeId);
                    const assignableRoles = personaKey === 'super_admin'
                      ? Object.values(ROLE_META)
                      : [ROLE_META.employee, ROLE_META.manager];
                    return (
                      <tr key={u.id}>
                        <td><strong>{u.employeeId}</strong></td>
                        <td>
                          <strong>{u.name}</strong>
                          <div className="muted-xs">{u.email}</div>
                        </td>
                        <td>{u.department}</td>
                        <td><span className={ROLE_META[u.role]?.badgeClass || 'pill-blue-soft'}>{ROLE_META[u.role]?.shortLabel || u.role}</span></td>
                        <td>
                          <select
                            value={u.role}
                            disabled={isSelf || isProtectedAdmin || !onUpdateUserRole}
                            onChange={(e) => onUpdateUserRole?.(u.id, { role: e.target.value })}
                            className="city-select"
                          >
                            {isProtectedAdmin || isSelf ? (
                              <option value={u.role}>{ROLE_META[u.role]?.label || u.role}</option>
                            ) : (
                              assignableRoles.map((rm) => (
                                <option key={rm.key} value={rm.key}>{rm.label}</option>
                              ))
                            )}
                          </select>
                        </td>
                        <td>
                          {isSelf || isProtectedAdmin ? (
                            <span className="muted-xs">{u.isActive ? 'Active (Protected)' : 'Blocked'}</span>
                          ) : (
                            <div className="action-btn-group">
                              {onIssueLogin && (
                                <button
                                  type="button"
                                  className="btn-outline btn-xs"
                                  onClick={() => onIssueLogin(matchedEmp || { id: u.employeeId, name: u.name, email: u.email })}
                                >
                                  Reset Password
                                </button>
                              )}
                              {onSetLoginActive && (
                                <button
                                  type="button"
                                  className={`btn-xs ${u.isActive ? 'btn-reject' : 'btn-approve'}`}
                                  onClick={() => onSetLoginActive(matchedEmp || { id: u.employeeId, name: u.name }, !u.isActive)}
                                >
                                  {u.isActive ? 'Block Access' : 'Allow Access'}
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="hrms-card">
            <div className="card-head">
              <h3><Users size={16} className="txt-green" /> HR Admin — Onboarding Pipeline ({onboardingRecords.length})</h3>
              <button type="button" className="card-link" onClick={() => onNavigate('onboarding')}>Open Full Onboarding Console</button>
            </div>
            {onboardingRecords.length === 0 && <div className="admin-empty-box">Nobody is joining at the moment.</div>}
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
              <h3><Laptop size={16} className="txt-blue" /> Confidential Grievances, Letters &amp; IT/Asset Requests</h3>
            </div>
            <div className="table-scroll-wrap">
              <table className="hrms-table">
                <thead>
                  <tr><th>ID</th><th>Category</th><th>Subject</th><th>Priority</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {[...grievances, ...openAssets].map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.id}</strong></td>
                      <td><span className="pill-amber">{r.category}</span></td>
                      <td>
                        <strong>{r.employeeName}: {r.subject}</strong>
                        {r.details && <div className="muted-xs">{r.details}</div>}
                      </td>
                      <td>{r.priority}</td>
                      <td><span className={r.status === 'Resolved' ? 'pill-green' : 'pill-amber'}>{r.status}</span></td>
                      <td>
                        {r.status !== 'Resolved' && !onResolveHrRequest ? (
                          <span className="muted-xs">With HR Admin</span>
                        ) : r.status !== 'Resolved' ? (
                          <button type="button" className="btn-xs btn-approve" onClick={() => onResolveHrRequest?.(r.id)}>
                            Resolve
                          </button>
                        ) : (
                          <DecisionNote item={r} verb="Resolved" />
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
              <h3>L2 Exit Clearance Approvals (HR, Assets &amp; F&amp;F)</h3>
              <button type="button" className="card-link" onClick={() => onNavigate('offboarding')}>Full Exit Workflow</button>
            </div>
            {offboardingRequests.length === 0 && <div className="admin-empty-box">Nobody is leaving at the moment.</div>}
            {offboardingRequests.map((off) => (
              <div key={off.id} className="mgr-queue-row">
                <div>
                  <strong>{off.employeeName} ({off.employeeId})</strong>
                  <span>Status: {off.status} · LWD: {off.lastWorkingDay}</span>
                </div>
                {onApproveOffboarding && off.approvals?.some((step) => step.level === 2 && step.status === 'Pending') && <button
                  type="button"
                  className="btn-xs btn-approve"
                  onClick={() => onApproveOffboarding?.(off.id, { level: 2, decision: 'Approved', note: 'Assets, exit interview & F&F cleared (HR Admin)' })}
                >
                  Clear L2 HR &amp; Assets
                </button>}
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
                  {onUpdateLeaveStatus && <div className="action-btn-group">
                    <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateLeaveStatus?.(lv.id, 'Approved')}>
                      <CheckCircle2 size={13} /> Accept
                    </button>
                    <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateLeaveStatus?.(lv.id, 'Rejected')}>
                      <XCircle size={13} /> Reject
                    </button>
                  </div>}
                </div>
              ))
            )}
          </div>

          <div className="hrms-card">
            <div className="card-head">
              <h3>Pending Travel Claims ({pendingReimbs.length}) &amp; Attendance Corrections ({pendingRegs.length})</h3>
            </div>
            {pendingReimbs.map((rm) => (
              <div key={rm.id} className="mgr-queue-row">
                <div>
                  <strong>{rm.employeeName} · {rm.title} ({rm.category})</strong>
                  <span>Purpose: {rm.purpose || 'Business Claim'} · ₹{Number(rm.amount).toLocaleString('en-IN')}</span>
                </div>
                {onUpdateReimbursementStatus && <div className="action-btn-group">
                  <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateReimbursementStatus?.(rm.id, 'Approved')}>Accept</button>
                  <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateReimbursementStatus?.(rm.id, 'Rejected')}>Reject</button>
                </div>}
              </div>
            ))}
            {pendingRegs.map((rg) => (
              <div key={rg.id} className="mgr-queue-row">
                <div>
                  <strong>{rg.employeeName} · Attendance correction · {rg.summary}</strong>
                  <span>{correctionTimes(rg)} · {rg.reason}</span>
                </div>
                {onUpdateRegularizationStatus && <div className="action-btn-group">
                  <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateRegularizationStatus?.(rg.id, 'Approved')}>Accept</button>
                  <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateRegularizationStatus?.(rg.id, 'Rejected')}>Reject</button>
                </div>}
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
            Employees have self-service access to their Digital Mobile ID, 3-month Attendance Overview, Leave Tracker, Unified Payroll (View-Only), Reimbursements, Grievances/IT tickets, Help Desk AI Chatbot, and 2-level resignation approval.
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
