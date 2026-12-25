import React, { useState } from 'react';
import {
  Users,
  UserCheck,
  CalendarClock,
  ClipboardCheck,
  UserPlus,
  Megaphone,
  CheckCircle2,
  XCircle,
  Shield,
  ShieldCheck,
  ArrowUpRight,
  Crown,
  Building2,
} from 'lucide-react';
import { ROLE_META } from '../../data/roles';
import { COMPANY } from '../../data/company';
import { correctionTimes } from '../../utils/attendanceCalendar';
import { NoticeBoardCard, CompanyPoliciesCard } from '../../pages/policies/PolicyCenter';
import { ProxyAttendanceModal } from '../attendance/ProxyAttendancePanel';
import CompanyWorkforceDashboard from './CompanyWorkforceDashboard';
import { DigitalIdCard, MobileQrModal } from './DigitalIdCard';
import PunchInOutCard from './PunchInOutCard';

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
    { key: 'away', label: 'Not In', value: staffCount - present - late - onLeave, color: '#94a3b8', soft: '#f1f5f9' },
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

      <div className="att-capsule-grid">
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
  activeCompany,
  companies = [],
  canSwitchCompany = false,
  onSwitchCompany,
  isSwitchingCompany = false,
  currentEmployeeId,
  employees = [],
  punchState,
  punchLogs = [],
  isPunching = false,
  onTogglePunch,
  onProxyPunch,
  mobileVerified = false,
  onVerifyMobileDevice,
  leaveRequests = [],
  hrRequests = [],
  reimbursements = [],
  regularizations = [],
  onboardingRecords = [],
  offboardingRequests = [],
  announcements = [],
  policies = [],
  onUpdateLeaveStatus,
  onResolveHrRequest,
  onUpdateReimbursementStatus,
  onUpdateRegularizationStatus,
  onOpenPolicy,
  onOpenAddPolicy,
  onEditPolicy,
  onDeletePolicy,
  onOpenAckList,
  onQuickUploadPdf,
  onOpenModal,
  onNavigate,
}) {
  const company = activeCompany || COMPANY;
  const roleMeta = ROLE_META[personaKey] || ROLE_META.hr_admin;
  const isHrAdmin = personaKey === 'hr_admin';
  const isManager = personaKey === 'manager';
  const [showMobileQrModal, setShowMobileQrModal] = useState(false);
  const [showProxyModal, setShowProxyModal] = useState(false);
  // Nobody decides their own request.
  const waiting = (r) => r.status === 'Pending' && r.employeeId !== currentEmployeeId;
  const pendingLeaves = leaveRequests.filter(waiting);
  const pendingExpenses = reimbursements.filter(waiting);
  const pendingCorrections = regularizations.filter(waiting);
  const openHrTickets = hrRequests.filter((r) => r.status !== 'Resolved');
  const presentCount = employees.filter((e) => e.status === 'Present' || e.status === 'Late').length;
  const firstName = persona.firstName || (persona.name || 'Admin').split(' ')[0];

  const leaveClaimsCard = (
    <div className="hrms-card">
      <div className="card-head">
        <h3>Waiting for Approval ({pendingLeaves.length + pendingExpenses.length + pendingCorrections.length})</h3>
        <button type="button" className="card-link" onClick={() => onNavigate('leaves')}>
          All Leaves
        </button>
      </div>
      <div className="approval-queue admin-queue-scroll">
        {pendingLeaves.map((lv) => (
          <div key={lv.id} className="approval-item compact">
            <div className="approval-info">
              <strong>{lv.employee} · {lv.type} ({lv.days}d)</strong>
              <span>{lv.from} &rarr; {lv.to}</span>
            </div>
            {onUpdateLeaveStatus && (
              <div className="action-btn-group">
                <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateLeaveStatus(lv.id, 'Approved')}>
                  <CheckCircle2 size={13} /> Accept
                </button>
                <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateLeaveStatus(lv.id, 'Rejected')}>
                  <XCircle size={13} /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
        {pendingExpenses.map((ex) => (
          <div key={ex.id} className="approval-item compact">
            <div className="approval-info">
              <strong>{ex.employeeName} · {ex.title} (₹{Number(ex.amount).toLocaleString('en-IN')})</strong>
              <span>{ex.category} · {ex.purpose}</span>
            </div>
            {onUpdateReimbursementStatus && (
              <div className="action-btn-group">
                <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateReimbursementStatus(ex.id, 'Approved')}>
                  Accept
                </button>
                <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateReimbursementStatus(ex.id, 'Rejected')}>
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
        {pendingCorrections.map((reg) => (
          <div key={reg.id} className="approval-item compact">
            <div className="approval-info">
              <strong>{reg.employeeName} · Attendance correction</strong>
              <span>{reg.summary} · {correctionTimes(reg)} · {reg.reason}</span>
            </div>
            {onUpdateRegularizationStatus && (
              <div className="action-btn-group">
                <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateRegularizationStatus(reg.id, 'Approved')}>
                  Accept
                </button>
                <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateRegularizationStatus(reg.id, 'Rejected')}>
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
        {pendingLeaves.length + pendingExpenses.length + pendingCorrections.length === 0 && (
          <div className="admin-empty-box">Nothing is waiting for approval.</div>
        )}
      </div>
    </div>
  );

  const hrQueueCard = (
    <div className="hrms-card">
      <div className="card-head">
        <h3>HR / Grievance / IT Queue</h3>
        <button type="button" className="card-link" onClick={() => onNavigate('requests')}>
          View All
        </button>
      </div>
      <div className="approval-queue admin-queue-scroll">
        {openHrTickets.map((t) => (
          <div key={t.id} className="approval-item compact">
            <div className="approval-info">
              <strong>{t.employeeName} · {t.category}</strong>
              <span>{t.subject}</span>
            </div>
            {onResolveHrRequest && (
              <button type="button" className="btn-approve-sm" onClick={() => onResolveHrRequest(t.id)}>
                Resolve
              </button>
            )}
          </div>
        ))}
        {openHrTickets.length === 0 && (
          <div className="admin-empty-box">No open HR or IT requests.</div>
        )}
      </div>
    </div>
  );

  return (
    <div className="dashboard-container">
      {/* Original Admin Control Banner */}
      <div className="admin-banner">
        <div className="admin-banner-left">
          <span className="admin-shield-badge">
            <Shield size={15} /> {roleMeta.label} Control Center
          </span>
          <h1 className="dash-greeting">Welcome, {firstName} ({roleMeta.shortLabel})</h1>
          <p className="dash-subtitle">
            {isHrAdmin
              ? `${company.name} · Single-company HR overview`
              : personaKey === 'super_admin'
              ? `Managing ${company.name} · Multi-company governance (${companies.length} companies)`
              : `${company.name} · ${roleMeta.description}`}
          </p>
        </div>
        <div className="dash-header-actions">
          {personaKey === 'super_admin' ? (
            <button type="button" className="btn-primary" onClick={() => onNavigate('employees')}>
              <Users size={15} /> Employee Directory
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => onNavigate('leaves')}>
              <CalendarClock size={15} /> Leave Rules &amp; Holidays
            </button>
          )}
          <button type="button" className="btn-outline" onClick={() => onNavigate('role-workspace')}>
            <Crown size={15} /> {isHrAdmin ? 'Company Settings & Access' : 'Role Governance'}
          </button>
          {(isHrAdmin || isManager) && onProxyPunch && (
            <button type="button" className="btn-outline" onClick={() => setShowProxyModal(true)}>
              <UserCheck size={15} /> Proxy Attendance
            </button>
          )}
          {isHrAdmin && (
            <>
              <button type="button" className="btn-outline" onClick={() => onNavigate('payroll')}>
                Payroll
              </button>
              <button type="button" className="btn-outline" onClick={() => onOpenModal('policyEditor', null)}>
                <ShieldCheck size={15} /> Add Rule / Policy
              </button>
            </>
          )}
          {personaKey !== 'manager' && (
            <>
              <button type="button" className="btn-outline" onClick={() => onOpenModal('postAnnouncement')}>
                <Megaphone size={15} /> Upload Notice
              </button>
              <button type="button" className="btn-outline" onClick={() => onOpenModal('addEmployee')}>
                <UserPlus size={15} /> Add Employee
              </button>
            </>
          )}
        </div>
      </div>

      {canSwitchCompany && companies.length > 0 && (
        <div className="admin-company-bar" aria-label="Super Admin Company Switcher">
          <div className="admin-company-bar-label">
            <Building2 size={15} className="txt-blue" />
            <span>Switch Company ({companies.length}):</span>
          </div>
          <div className="admin-company-pills">
            {companies.map((cmp) => (
              <button
                key={cmp.id}
                type="button"
                disabled={isSwitchingCompany}
                className={`company-chip-btn ${company.id === cmp.id ? 'active' : ''}`}
                onClick={() => onSwitchCompany?.(cmp.id)}
              >
                <strong>{cmp.shortName || cmp.name}</strong>
                {typeof cmp.employeeCount === 'number' && (
                  <span className="company-chip-count">{cmp.employeeCount} staff</span>
                )}
              </button>
            ))}
          </div>
          <button type="button" className="card-link" onClick={() => onNavigate('role-workspace')}>
            Manage Companies
          </button>
        </div>
      )}

      {isHrAdmin ? (
        <>
          <section className="dash-row-3 admin-personal-row" aria-label="HR Admin ID, Punch and Approvals">
            <DigitalIdCard
              persona={persona}
              activeCompany={company}
              mobileVerified={mobileVerified}
              onNavigate={onNavigate}
              onOpenQrModal={() => setShowMobileQrModal(true)}
            />
            <PunchInOutCard
              punchState={punchState}
              regularizations={regularizations}
              currentEmployeeId={currentEmployeeId}
              punchLogs={punchLogs}
              isPunching={isPunching}
              onTogglePunch={onTogglePunch}
              onNavigate={onNavigate}
            />
            {leaveClaimsCard}
          </section>

          <CompanyWorkforceDashboard
            employees={employees}
            onboardingRecords={onboardingRecords}
            offboardingRequests={offboardingRequests}
            onNavigate={onNavigate}
          />
        </>
      ) : personaKey === 'super_admin' ? (
      /* Super Admin KPI Cards (Multi-Company, Staff, Attendance & Departments) */
      <section className="kpi-grid" aria-label="Organization Metrics">
        <div className="kpi-card kpi-indigo" onClick={() => onNavigate('role-workspace')} role="button" tabIndex={0}>
          <div className="kpi-icon-box indigo"><Building2 size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Managed Companies</span>
            <strong className="kpi-value">{companies.length || 1}</strong>
            <span className="kpi-meta">Active: {company.shortName || company.name}</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-blue" onClick={() => onNavigate('employees')} role="button" tabIndex={0}>
          <div className="kpi-icon-box blue"><Users size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Total Staff</span>
            <strong className="kpi-value">{employees.length}</strong>
            <span className="kpi-meta">{presentCount} checked in today</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-green" onClick={() => onNavigate('attendance', 'view-all')} role="button" tabIndex={0}>
          <div className="kpi-icon-box green"><UserCheck size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Attendance Today</span>
            <strong className="kpi-value">{employees.length ? Math.round((presentCount / employees.length) * 100) : 0}%</strong>
            <span className="kpi-meta">{presentCount} checked in · {employees.length - presentCount} away</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-purple" onClick={() => onNavigate('org-chart')} role="button" tabIndex={0}>
          <div className="kpi-icon-box purple"><ShieldCheck size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Departments</span>
            <strong className="kpi-value">{new Set(employees.map((e) => e.department).filter(Boolean)).size}</strong>
            <span className="kpi-meta">{announcements.length} active notices</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>
      </section>
      ) : (
      /* Manager KPI Cards */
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
            <span className="kpi-meta">2-Level exit workflow</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>
      </section>
      )}

      {/* Visual Breakdown & Action Queues */}
      {isManager && (
        <section className="dash-row-3 admin-personal-row" aria-label="Manager ID, Punch and Team Breakdown">
          <DigitalIdCard
            persona={persona}
            activeCompany={company}
            mobileVerified={mobileVerified}
            onNavigate={onNavigate}
            onOpenQrModal={() => setShowMobileQrModal(true)}
          />
          <PunchInOutCard
            punchState={punchState}
            regularizations={regularizations}
            currentEmployeeId={currentEmployeeId}
            punchLogs={punchLogs}
            isPunching={isPunching}
            onTogglePunch={onTogglePunch}
            onNavigate={onNavigate}
          />
          <div className="hrms-card">
            <div className="card-head">
              <h3>Workforce Attendance Breakdown</h3>
              <button type="button" className="card-link" onClick={() => onNavigate('attendance', 'view-all')}>
                View All
              </button>
            </div>
            <OrgAttendanceVisual employees={employees} />
          </div>
        </section>
      )}

      <section className={`dash-row-3 ${isHrAdmin || isManager ? 'cwd-queues' : ''}`}>
        {personaKey === 'super_admin' && (
          <div className="hrms-card">
            <div className="card-head">
              <h3>Workforce Attendance Breakdown</h3>
              <button type="button" className="card-link" onClick={() => onNavigate('attendance', 'view-all')}>
                View All
              </button>
            </div>
            <OrgAttendanceVisual employees={employees} />
          </div>
        )}

        {personaKey === 'super_admin' ? (
          <>
            <div className="hrms-card">
              <div className="card-head">
                <h3>Company Workforce Summary</h3>
                <button type="button" className="card-link" onClick={() => onNavigate('employees')}>
                  Directory
                </button>
              </div>
              <div className="approval-queue">
                {companies.map((cmp) => (
                  <div key={cmp.id} className="approval-item compact">
                    <div className="approval-info">
                      <strong>{cmp.name} ({cmp.code})</strong>
                      <span>{cmp.location || 'India'} · {cmp.employeeCount ?? (company.id === cmp.id ? employees.length : 0)} Staff</span>
                    </div>
                    {cmp.id === company.id ? (
                      <span className="pill-green">Active</span>
                    ) : (
                      <button type="button" className="btn-xs btn-outline" onClick={() => onSwitchCompany?.(cmp.id)}>
                        Switch
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <NoticeBoardCard
              announcements={announcements}
              policies={[]}
              personaKey={personaKey}
              onOpenAnnouncements={() => onOpenModal('announcements')}
              onOpenPostAnnouncement={() => onOpenModal('postAnnouncement')}
            />
          </>
        ) : isHrAdmin ? (
          <>
            {hrQueueCard}
            <NoticeBoardCard
              announcements={announcements}
              policies={policies}
              personaKey={personaKey}
              onOpenPolicy={onOpenPolicy}
              onOpenAnnouncements={() => onOpenModal('announcements')}
              onOpenPostAnnouncement={() => onOpenModal('postAnnouncement')}
            />
          </>
        ) : (
          <>
            {leaveClaimsCard}
            {hrQueueCard}
          </>
        )}
      </section>

      {isHrAdmin ? (
        <section className="dash-row-policies">
          <CompanyPoliciesCard
            policies={policies}
            personaKey={personaKey}
            currentEmployeeId={currentEmployeeId}
            totalEmployeesCount={employees.length}
            onOpenPolicy={onOpenPolicy}
            onOpenAddPolicy={onOpenAddPolicy}
            onEditPolicy={onEditPolicy}
            onDeletePolicy={onDeletePolicy}
            onOpenAckList={onOpenAckList}
            onQuickUploadPdf={onQuickUploadPdf}
            onViewAll={() => onNavigate('policies')}
            limit={7}
          />
        </section>
      ) : personaKey !== 'super_admin' && (
        <section className="admin-notice-policy-row">
          <NoticeBoardCard
            announcements={announcements}
            policies={policies}
            personaKey={personaKey}
            onOpenPolicy={onOpenPolicy}
            onOpenAnnouncements={() => onOpenModal('announcements')}
            onOpenPostAnnouncement={() => onOpenModal('postAnnouncement')}
          />

          <CompanyPoliciesCard
            policies={policies}
            personaKey={personaKey}
            currentEmployeeId={currentEmployeeId}
            totalEmployeesCount={employees.length}
            onOpenPolicy={onOpenPolicy}
            onOpenAddPolicy={onOpenAddPolicy}
            onEditPolicy={onEditPolicy}
            onDeletePolicy={onDeletePolicy}
            onOpenAckList={onOpenAckList}
            onQuickUploadPdf={onQuickUploadPdf}
            onViewAll={() => onNavigate('policies')}
            limit={7}
          />
        </section>
      )}

      {(isHrAdmin || isManager) && (
        <MobileQrModal
          open={showMobileQrModal}
          persona={persona}
          activeCompany={company}
          onClose={() => setShowMobileQrModal(false)}
          onVerifyMobileDevice={onVerifyMobileDevice}
        />
      )}

      {(isHrAdmin || isManager) && onProxyPunch && (
        <ProxyAttendanceModal
          open={showProxyModal}
          personaKey={personaKey}
          currentEmployeeId={currentEmployeeId}
          employees={employees}
          onClose={() => setShowProxyModal(false)}
          onSubmit={onProxyPunch}
        />
      )}
    </div>
  );
}
