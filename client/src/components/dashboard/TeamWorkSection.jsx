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
} from 'lucide-react';
import { ROLE_META } from '../../data/roles';
import { correctionTimes } from '../../utils/attendanceCalendar';
import { ProxyAttendanceModal } from '../attendance/ProxyAttendancePanel';
import CompanyWorkforceDashboard from './CompanyWorkforceDashboard';
import OrgAttendanceVisual from './OrgAttendanceVisual';

/** Second part of the dashboard for a manager and HR Admin: their tools, waiting approvals and team numbers. */
export default function TeamWorkSection({
  personaKey,
  currentEmployeeId,
  employees = [],
  onProxyPunch,
  leaveRequests = [],
  hrRequests = [],
  reimbursements = [],
  regularizations = [],
  onboardingRecords = [],
  offboardingRequests = [],
  onUpdateLeaveStatus,
  onResolveHrRequest,
  onUpdateReimbursementStatus,
  onUpdateRegularizationStatus,
  onOpenModal,
  onNavigate,
}) {
  const isHrAdmin = personaKey === 'hr_admin';
  const [showProxyModal, setShowProxyModal] = useState(false);
  // Nobody decides their own request.
  const waiting = (r) => r.status === 'Pending' && r.employeeId !== currentEmployeeId;
  const pendingLeaves = leaveRequests.filter(waiting);
  const pendingExpenses = reimbursements.filter(waiting);
  const pendingCorrections = regularizations.filter(waiting);
  const openHrTickets = hrRequests.filter((r) => r.status !== 'Resolved');
  const myTeam = employees.filter((e) => e.reportingManagerId === currentEmployeeId);
  const presentCount = myTeam.filter((e) => e.status === 'Present' || e.status === 'Late').length;

  const leaveClaimsCard = (
    <div className="hrms-card">
      <div className="card-head">
        <h3>Waiting for Approval ({pendingLeaves.length + pendingExpenses.length + pendingCorrections.length})</h3>
        <button type="button" className="card-link" onClick={() => onNavigate('leaves', 'requests')}>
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
    <>
      <div className="admin-banner">
        <div className="admin-banner-left">
          <span className="admin-shield-badge">
            <Shield size={15} /> {ROLE_META[personaKey].label} Control Center
          </span>
        </div>
        <div className="dash-header-actions">
          <button type="button" className="btn-primary" onClick={() => onNavigate('leaves', 'rules')}>
            <CalendarClock size={15} /> Leave Rules &amp; Holidays
          </button>
          <button type="button" className="btn-outline" onClick={() => onNavigate('role-workspace')}>
            <Crown size={15} /> {isHrAdmin ? 'Company Settings & Access' : 'Role Governance'}
          </button>
          {onProxyPunch && (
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

      {!isHrAdmin && (
        <section className="kpi-grid" aria-label="Organization Metrics">
          <div className="kpi-card kpi-blue" onClick={() => onNavigate('my-team')} role="button" tabIndex={0}>
            <div className="kpi-icon-box blue"><Users size={18} /></div>
            <div className="kpi-content">
              <span className="kpi-label">My Team</span>
              <strong className="kpi-value">{myTeam.length}</strong>
              <span className="kpi-meta">{presentCount} checked in today</span>
            </div>
            <ArrowUpRight size={15} className="kpi-arrow" />
          </div>

          <div className="kpi-card kpi-green" onClick={() => onNavigate('leaves', 'requests')} role="button" tabIndex={0}>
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

      <section className={isHrAdmin ? 'two-col-grid' : 'dash-row-3 team-work-row'}>
        {!isHrAdmin && (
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
        {leaveClaimsCard}
        {hrQueueCard}
      </section>

      {isHrAdmin && (
        <CompanyWorkforceDashboard
          employees={employees}
          onboardingRecords={onboardingRecords}
          offboardingRequests={offboardingRequests}
          onNavigate={onNavigate}
        />
      )}

      {onProxyPunch && (
        <ProxyAttendanceModal
          open={showProxyModal}
          personaKey={personaKey}
          currentEmployeeId={currentEmployeeId}
          employees={employees}
          onClose={() => setShowProxyModal(false)}
          onSubmit={onProxyPunch}
        />
      )}
    </>
  );
}
