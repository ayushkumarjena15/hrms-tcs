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
  Crown,
} from 'lucide-react';
import { ROLE_META } from '../../data/demoAccounts';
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
  personaKey,
  currentEmployeeId,
  employees = [],
  leaveRequests = [],
  hrRequests = [],
  reimbursements = [],
  onboardingRecords = [],
  offboardingRequests = [],
  announcements = [],
  policies = [],
  onUpdateLeaveStatus,
  onResolveHrRequest,
  onUpdateReimbursementStatus,
  onOpenPolicy,
  onToggleAcknowledgePolicy,
  onOpenAddPolicy,
  onEditPolicy,
  onDeletePolicy,
  onOpenAckList,
  onQuickUploadPdf,
  onOpenModal,
  onNavigate,
}) {
  const roleMeta = ROLE_META[personaKey] || ROLE_META.admin;
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'Pending');
  const openHrTickets = hrRequests.filter((r) => r.status !== 'Resolved');
  const pendingExpenses = reimbursements.filter((r) => r.status === 'Pending');
  const presentCount = employees.filter((e) => e.status === 'Present' || e.status === 'Late').length;
  const totalPayroll = employees.reduce((sum, e) => sum + Number(e.salaryMonthly || 70000), 0);
  const firstName = persona.firstName || (persona.name || 'Admin').split(' ')[0];

  return (
    <div className="dashboard-container">
      {/* Original Admin Control Banner */}
      <div className="admin-banner">
        <div className="admin-banner-left">
          <span className="admin-shield-badge">
            <Shield size={15} /> {roleMeta.label} Control Center
          </span>
          <h1 className="dash-greeting">Welcome, {firstName} ({roleMeta.shortLabel})</h1>
          <p className="dash-subtitle">{roleMeta.description}</p>
        </div>
        <div className="dash-header-actions">
          <button type="button" className="btn-primary" onClick={() => onNavigate('leaves')}>
            <CalendarClock size={15} /> Leave Policy &amp; Holidays
          </button>
          <button type="button" className="btn-outline" onClick={() => onNavigate('role-workspace')}>
            <Crown size={15} /> Role Governance
          </button>
          {personaKey !== 'manager' && (
            <>
              <button type="button" className="btn-outline" onClick={() => onOpenModal('postAnnouncement')}>
                <Megaphone size={15} /> Post Notice
              </button>
              <button type="button" className="btn-outline" onClick={() => onOpenModal('addEmployee')}>
                <UserPlus size={15} /> Add Employee
              </button>
            </>
          )}
        </div>
      </div>

      {/* Signature 5 Admin KPI Cards */}
      <section className="kpi-grid" aria-label="Organization Metrics">
        <div className="kpi-card kpi-blue" onClick={() => onNavigate('employees')} role="button" tabIndex={0}>
          <div className="kpi-icon-box blue"><Users size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Total Staff</span>
            <strong className="kpi-value">{employees.length}</strong>
            <span className="kpi-meta">{presentCount} checked in today</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-green" onClick={() => onNavigate('leaves')} role="button" tabIndex={0}>
          <div className="kpi-icon-box green"><CalendarClock size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Pending Leaves</span>
            <strong className="kpi-value">{pendingLeaves.length}</strong>
            <span className="kpi-meta">Accept / Reject queue</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-purple" onClick={() => onNavigate('requests')} role="button" tabIndex={0}>
          <div className="kpi-icon-box purple"><ClipboardCheck size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">HR / IT Tickets</span>
            <strong className="kpi-value">{openHrTickets.length}</strong>
            <span className="kpi-meta">Grievances &amp; Assets</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-amber" onClick={() => onNavigate('onboarding')} role="button" tabIndex={0}>
          <div className="kpi-icon-box amber"><UserCheck size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Onboarding / Exits</span>
            <strong className="kpi-value">{onboardingRecords.length} / {offboardingRequests.length}</strong>
            <span className="kpi-meta">4-Level exit workflow</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-indigo" onClick={() => onNavigate('payroll')} role="button" tabIndex={0}>
          <div className="kpi-icon-box indigo"><Wallet size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Monthly Payroll</span>
            <strong className="kpi-value">₹ {(totalPayroll / 100000).toFixed(2)}L</strong>
            <span className="kpi-meta">Unified Tax &amp; Slips</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>
      </section>

      {/* Visual Breakdown & Action Queues */}
      <section className="dash-row-3">
        <div className="hrms-card">
          <div className="card-head">
            <h3>Workforce Attendance Breakdown</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('attendance', 'view-all')}>
              View All
            </button>
          </div>
          <OrgAttendanceVisual employees={employees} />
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>Leave &amp; Claim Approvals</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('leaves')}>
              All Leaves
            </button>
          </div>
          <div className="approval-queue">
            {pendingLeaves.map((lv) => (
              <div key={lv.id} className="approval-item compact">
                <div className="approval-info">
                  <strong>{lv.employee} · {lv.type} ({lv.days}d)</strong>
                  <span>{lv.from} &rarr; {lv.to}</span>
                </div>
                <div className="action-btn-group">
                  <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateLeaveStatus(lv.id, 'Approved')}>
                    <CheckCircle2 size={13} /> Accept
                  </button>
                  <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateLeaveStatus(lv.id, 'Rejected')}>
                    <XCircle size={13} /> Reject
                  </button>
                </div>
              </div>
            ))}
            {pendingExpenses.map((ex) => (
              <div key={ex.id} className="approval-item compact">
                <div className="approval-info">
                  <strong>{ex.title} (₹{Number(ex.amount).toLocaleString('en-IN')})</strong>
                  <span>{ex.category} · {ex.purpose}</span>
                </div>
                <div className="action-btn-group">
                  <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateReimbursementStatus(ex.id, 'Approved')}>
                    Accept
                  </button>
                  <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateReimbursementStatus(ex.id, 'Rejected')}>
                    Reject
                  </button>
                </div>
              </div>
            ))}
            {pendingLeaves.length === 0 && pendingExpenses.length === 0 && (
              <div className="admin-empty-box">All leaves &amp; travel claims approved!</div>
            )}
          </div>
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>HR / Grievance / IT Queue</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('requests')}>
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
                <button type="button" className="btn-approve-sm" onClick={() => onResolveHrRequest(t.id, 'Resolved')}>
                  Resolve
                </button>
              </div>
            ))}
            {openHrTickets.length === 0 && (
              <div className="admin-empty-box">All HR &amp; IT tickets resolved!</div>
            )}
          </div>
        </div>
      </section>

      <section className="admin-notice-policy-row">
        <NoticeBoardCard
          announcements={announcements}
          personaKey={personaKey}
          onOpenAnnouncements={() => onOpenModal('announcements')}
          onOpenPostAnnouncement={() => onOpenModal('postAnnouncement')}
        />

        <CompanyPoliciesCard
          policies={policies}
          personaKey={personaKey}
          currentEmployeeId={currentEmployeeId}
          totalEmployeesCount={employees.length}
          onOpenPolicy={onOpenPolicy}
          onToggleAcknowledge={onToggleAcknowledgePolicy}
          onOpenAddPolicy={onOpenAddPolicy}
          onEditPolicy={onEditPolicy}
          onDeletePolicy={onDeletePolicy}
          onOpenAckList={onOpenAckList}
          onQuickUploadPdf={onQuickUploadPdf}
          onViewAll={() => onNavigate('policies')}
          limit={5}
        />
      </section>
    </div>
  );
}
