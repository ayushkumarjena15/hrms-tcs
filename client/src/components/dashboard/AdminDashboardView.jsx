import React from 'react';
import {
  Users,
  UserCheck,
  CalendarClock,
  ClipboardCheck,
  Wallet,
  UserPlus,
  Megaphone,
  CheckCircle2,
  XCircle,
  PlayCircle,
  Shield,
  ArrowUpRight,
} from 'lucide-react';
import { DEPARTMENT_HEADCOUNT } from '../../data/mockHrmsData';
import { NoticeBoardCard, CompanyPoliciesCard } from '../../pages/policies/PolicyCenter';

function OrgAttendanceVisual({ employees }) {
  const present = employees.filter((e) => e.status === 'Present').length;
  const late = employees.filter((e) => e.status === 'Late').length;
  const onLeave = employees.filter((e) => e.status === 'On Leave').length;
  const staffCount = employees.length;
  const total = staffCount || 1;
  const pctNum = (val) => (val / total) * 100;

  const items = [
    { key: 'present', label: 'Present', value: present, color: '#16a34a', soft: '#dcfce7' },
    { key: 'late', label: 'Late', value: late, color: '#f59e0b', soft: '#fef3c7' },
    { key: 'onLeave', label: 'On Leave', value: onLeave, color: '#ef4444', soft: '#fee2e2' },
  ];

  return (
    <div className="att-bar-widget">
      <div className="att-summary-strip">
        <div className="att-total-box">
          <strong>{staffCount}</strong>
          <span>Active Staff</span>
        </div>
        <span className="pill-green">
          {staffCount ? Math.round(((present + late) / staffCount) * 100) : 0}% Checked In
        </span>
      </div>

      <div className="att-stacked-track">
        {items.map((item) =>
          item.value > 0 ? (
            <div
              key={item.key}
              className="att-stacked-seg"
              style={{ width: `${pctNum(item.value)}%`, background: item.color }}
            />
          ) : null
        )}
      </div>

      <div className="att-capsule-grid three-cols">
        {items.map((item) => {
          const heightPct = item.value === 0 ? 0 : Math.max(16, Math.round(pctNum(item.value)));
          return (
            <div key={item.key} className="att-capsule-col">
              <strong className="att-cap-count">{item.value}</strong>
              <div className="att-cap-track" style={{ background: item.soft }}>
                <div className="att-cap-fill" style={{ height: `${heightPct}%`, background: item.color }} />
              </div>
              <span className="att-cap-pct">{pctNum(item.value).toFixed(0)}%</span>
              <span className="att-cap-lbl">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminDashboardView({
  persona,
  employees,
  leaveRequests,
  hrRequests,
  reimbursements,
  payrollReleased,
  policies = [],
  announcements = [],
  onUpdateLeaveStatus,
  onResolveHrRequest,
  onUpdateReimbursementStatus,
  onReleasePayroll,
  onNavigate,
  onOpenAddEmployee,
  onOpenPostAnnouncement,
  onOpenAnnouncements,
  onOpenPolicy,
  onOpenAddPolicy,
  onEditPolicy,
  onDeletePolicy,
  onOpenAckList,
  onQuickUploadPdf,
}) {
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'Pending');
  const openHrTickets = hrRequests.filter((r) => r.status !== 'Resolved');
  const pendingExpenses = reimbursements.filter((r) => r.status === 'Pending');
  const presentCount = employees.filter((e) => e.status === 'Present' || e.status === 'Late').length;
  const totalPayroll = employees.reduce((sum, e) => sum + e.salaryMonthly, 0);

  return (
    <div className="dashboard-container">
      {/* Admin Control Banner */}
      <div className="admin-banner">
        <div className="admin-banner-left">
          <span className="admin-shield-badge">
            <Shield size={15} /> Admin Control Center
          </span>
          <h1 className="dash-greeting">Welcome, {persona.firstName} (Admin View)</h1>
          <p className="dash-subtitle">
            Manage organization-wide employees, leave approvals, HR tickets, and monthly payroll runs.
          </p>
        </div>
        <div className="dash-header-actions">
          <button type="button" className="btn-outline" onClick={onOpenPostAnnouncement}>
            <Megaphone size={15} /> Post Announcement
          </button>
          <button type="button" className="btn-primary" onClick={onOpenAddEmployee}>
            <UserPlus size={15} /> Add Employee
          </button>
        </div>
      </div>

      {/* 5 Admin KPI Cards */}
      <section className="kpi-grid" aria-label="Admin Organization Metrics">
        <div className="kpi-card kpi-blue" onClick={() => onNavigate('admin-employees')} role="button" tabIndex={0}>
          <div className="kpi-icon-box blue"><Users size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Total Employees</span>
            <strong className="kpi-value">{employees.length}</strong>
            <span className="kpi-meta">{presentCount} checked in today</span>
            <span className="kpi-link">Open Directory</span>
          </div>
        </div>

        <div className="kpi-card kpi-green" onClick={() => onNavigate('admin-attendance')} role="button" tabIndex={0}>
          <div className="kpi-icon-box green"><UserCheck size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Attendance Rate</span>
            <strong className="kpi-value">{Math.round((presentCount / (employees.length || 1)) * 100)}%</strong>
            <span className="kpi-meta">{presentCount} / {employees.length} active today</span>
            <span className="kpi-pill pill-green">Healthy</span>
          </div>
        </div>

        <div className="kpi-card kpi-amber" onClick={() => onNavigate('leave')} role="button" tabIndex={0}>
          <div className="kpi-icon-box amber"><CalendarClock size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Leave Approvals</span>
            <strong className="kpi-value">{pendingLeaves.length}</strong>
            <span className="kpi-meta">Pending review</span>
            <span className="kpi-link">Review Leaves</span>
          </div>
        </div>

        <div className="kpi-card kpi-purple" onClick={() => onNavigate('hr-requests')} role="button" tabIndex={0}>
          <div className="kpi-icon-box purple"><ClipboardCheck size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Open Tickets & Claims</span>
            <strong className="kpi-value">{openHrTickets.length + pendingExpenses.length}</strong>
            <span className="kpi-meta">{openHrTickets.length} HR · {pendingExpenses.length} Expense</span>
            <span className="kpi-link">Action Queue</span>
          </div>
        </div>

        <div className="kpi-card kpi-sky" onClick={() => onNavigate('payroll')} role="button" tabIndex={0}>
          <div className="kpi-icon-box sky"><Wallet size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Monthly Payroll</span>
            <strong className="kpi-value">₹ {(totalPayroll / 100000).toFixed(2)}L</strong>
            <span className="kpi-meta">{payrollReleased ? 'Released for Nov' : 'Ready to disburse'}</span>
            <span className={`kpi-pill ${payrollReleased ? 'pill-green' : 'pill-amber'}`}>
              {payrollReleased ? 'Released' : 'Pending Run'}
            </span>
          </div>
        </div>
      </section>

      {/* Row 2: Leave Approval Queue | Org Attendance Donut | Employee Directory Snapshot */}
      <section className="admin-row-2">
        <div className="hrms-card">
          <div className="card-head">
            <h3>Pending Leave Approvals ({pendingLeaves.length})</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('leave')}>
              Manage All
            </button>
          </div>
          {pendingLeaves.length === 0 ? (
            <div className="admin-empty-box">All leave requests have been reviewed!</div>
          ) : (
            <div className="approval-queue">
              {pendingLeaves.map((req) => (
                <div key={req.id} className="approval-item">
                  <div className="approval-info">
                    <strong>{req.employee}</strong>
                    <span>{req.type} · {req.days}d ({req.from} → {req.to})</span>
                    <small>{req.reason}</small>
                  </div>
                  <div className="approval-btns">
                    <button
                      type="button"
                      className="btn-approve-sm"
                      onClick={() => onUpdateLeaveStatus(req.id, 'Approved')}
                    >
                      <CheckCircle2 size={14} /> Approve
                    </button>
                    <button
                      type="button"
                      className="btn-reject-sm"
                      onClick={() => onUpdateLeaveStatus(req.id, 'Rejected')}
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>Today&apos;s Team Attendance</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('admin-attendance')}>
              Full Report
            </button>
          </div>
          <OrgAttendanceVisual employees={employees} />
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>Department Headcount</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('reports')}>
              Analytics
            </button>
          </div>
          <div className="leave-bars">
            {DEPARTMENT_HEADCOUNT.map((dep) => (
              <div key={dep.name} className="leave-bar-row">
                <div className="leave-bar-top">
                  <span className="leave-name">{dep.name}</span>
                  <span className="leave-ratio">{dep.count} staff</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${(dep.count / dep.total) * 100}%`, background: dep.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Row 3: Employee Directory Preview | HR & Expense Queue | Payroll Batch Control */}
      <section className="admin-row-3">
        <div className="hrms-card">
          <div className="card-head">
            <h3>Employee Directory Snapshot</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('admin-employees')}>
              View All ({employees.length}) <ArrowUpRight size={12} />
            </button>
          </div>
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Check-In</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {employees.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <div className="admin-empty-box">No employees added yet. Click &quot;Add Employee&quot; above to begin.</div>
                  </td>
                </tr>
              ) : (
                employees.slice(0, 5).map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <strong>{emp.name}</strong>
                      <div className="muted" style={{ fontSize: 11 }}>{emp.id} · {emp.designation}</div>
                    </td>
                    <td>{emp.department}</td>
                    <td>{emp.checkIn}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          emp.status === 'Present' ? 'present' : emp.status === 'Late' ? 'late' : 'absent'
                        }`}
                      >
                        {emp.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>HR Tickets & Expense Queue</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('hr-requests')}>
              View All
            </button>
          </div>
          <div className="approval-queue">
            {openHrTickets.map((t) => (
              <div key={t.id} className="approval-item compact">
                <div className="approval-info">
                  <strong>{t.id} · {t.category}</strong>
                  <span>{t.subject}</span>
                </div>
                <button
                  type="button"
                  className="btn-approve-sm"
                  onClick={() => onResolveHrRequest(t.id)}
                >
                  Resolve
                </button>
              </div>
            ))}
            {pendingExpenses.map((ex) => (
              <div key={ex.id} className="approval-item compact">
                <div className="approval-info">
                  <strong>{ex.id} · ₹ {ex.amount.toLocaleString('en-IN')}</strong>
                  <span>{ex.title} ({ex.category})</span>
                </div>
                <button
                  type="button"
                  className="btn-approve-sm"
                  onClick={() => onUpdateReimbursementStatus(ex.id, 'Approved')}
                >
                  Approve
                </button>
              </div>
            ))}
            {openHrTickets.length === 0 && pendingExpenses.length === 0 && (
              <div className="admin-empty-box">No open HR tickets or expense claims!</div>
            )}
          </div>
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>Payroll Batch Control</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('payroll')}>
              Details
            </button>
          </div>
          <div className="payroll-box">
            <div className="payroll-col">
              <span className="payroll-month">November 2026 Batch</span>
              <span className="payroll-lbl">Estimated Net Payout ({employees.length} employees)</span>
              <strong className="payroll-net">₹ {totalPayroll.toLocaleString('en-IN')}.00</strong>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 12, margin: '4px 0 14px' }}>
            {payrollReleased
              ? 'November 2026 payroll batch has been approved and released to employee accounts.'
              : 'Verify attendance & leave deductions, then release the November 2026 payroll batch.'}
          </p>
          <button
            type="button"
            className={payrollReleased ? 'btn-outline' : 'btn-primary'}
            onClick={onReleasePayroll}
            disabled={payrollReleased}
          >
            <PlayCircle size={15} />
            {payrollReleased ? 'Payroll Batch Released ✓' : 'Approve & Release Payroll'}
          </button>
        </div>
      </section>

      {/* Row 4: Notice Board | Company Policies Administration */}
      <section className="admin-notice-policy-row">
        <NoticeBoardCard
          announcements={announcements}
          personaKey="admin"
          onOpenAnnouncements={onOpenAnnouncements}
          onOpenPostAnnouncement={onOpenPostAnnouncement}
        />

        <CompanyPoliciesCard
          policies={policies}
          personaKey="admin"
          currentEmployeeId={persona.id}
          totalEmployeesCount={employees.length}
          onOpenPolicy={onOpenPolicy}
          onOpenAddPolicy={onOpenAddPolicy}
          onEditPolicy={onEditPolicy}
          onDeletePolicy={onDeletePolicy}
          onOpenAckList={onOpenAckList}
          onQuickUploadPdf={onQuickUploadPdf}
          onViewAll={() => onNavigate('policy')}
          limit={5}
        />
      </section>
    </div>
  );
}

