import React from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Crown,
  Megaphone,
  Plus,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { ROLE_META } from '../../data/demoAccounts';
import { CompanyPoliciesCard, NoticeBoardCard } from '../../pages/policies/PolicyCenter';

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
  const pendingClaims = reimbursements.filter((r) => r.status === 'Pending');
  const openTickets = hrRequests.filter((h) => h.status !== 'Resolved');

  return (
    <div className="dashboard-grid">
      <div className="hrms-card admin-banner-card">
        <div>
          <span className={roleMeta.badgeClass}>
            <Crown size={12} /> {roleMeta.label} Dashboard
          </span>
          <h2 style={{ marginTop: 6 }}>Welcome, {persona.name}</h2>
          <p className="muted-sm">{roleMeta.description}</p>
        </div>
        <div className="module-actions-row">
          <button type="button" className="btn-outline" onClick={() => onNavigate('role-workspace')}>
            Open {roleMeta.shortLabel} Console
          </button>
          {personaKey !== 'manager' && (
            <>
              <button type="button" className="btn-outline" onClick={() => onOpenModal('postAnnouncement')}>
                <Megaphone size={15} /> Post Notice
              </button>
              <button type="button" className="btn-primary" onClick={() => onOpenModal('addEmployee')}>
                <UserPlus size={15} /> Add Employee
              </button>
            </>
          )}
        </div>
      </div>

      {/* Executive KPI Summary for Admins & Managers */}
      <div className="admin-kpi-grid">
        <div className="hrms-card admin-kpi">
          <span>Active Workforce</span>
          <strong>{employees.length}</strong>
        </div>
        <div className="hrms-card admin-kpi">
          <span>Pending Leave Approvals</span>
          <strong className="txt-amber">{pendingLeaves.length}</strong>
        </div>
        <div className="hrms-card admin-kpi">
          <span>Pending Travel / Claims</span>
          <strong className="txt-blue">{pendingClaims.length}</strong>
        </div>
        <div className="hrms-card admin-kpi">
          <span>Onboarding / Exits Active</span>
          <strong>
            {onboardingRecords.length} / {offboardingRequests.length}
          </strong>
        </div>
      </div>

      {/* Manager / Admin Approval Queues */}
      <div className="dash-row-2">
        <div className="hrms-card" style={{ gridColumn: 'span 2' }}>
          <div className="card-head">
            <h3>
              <ClipboardCheck size={16} className="txt-blue" /> Pending Approvals Inbox (Accept / Reject)
            </h3>
            <button type="button" className="card-link" onClick={() => onNavigate('leaves')}>
              View All Leaves
            </button>
          </div>
          {pendingLeaves.length === 0 && pendingClaims.length === 0 ? (
            <div className="admin-empty-box">All team leave &amp; claim approvals are clear!</div>
          ) : (
            <div className="admin-inbox-list">
              {pendingLeaves.map((lv) => (
                <div key={lv.id} className="mgr-queue-row">
                  <div>
                    <strong>Leave · {lv.employee} ({lv.type} · {lv.days}d)</strong>
                    <span>{lv.from} &rarr; {lv.to} · {lv.reason}</span>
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
              {pendingClaims.map((rm) => (
                <div key={rm.id} className="mgr-queue-row">
                  <div>
                    <strong>{rm.category} · {rm.title} (₹{Number(rm.amount).toLocaleString('en-IN')})</strong>
                    <span>Purpose: {rm.purpose} · {rm.travelCity}</span>
                  </div>
                  <div className="action-btn-group">
                    <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateReimbursementStatus(rm.id, 'Approved')}>
                      <CheckCircle2 size={13} /> Accept
                    </button>
                    <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateReimbursementStatus(rm.id, 'Rejected')}>
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <NoticeBoardCard
          announcements={announcements}
          personaKey={personaKey}
          onOpenAnnouncements={() => onOpenModal('announcements')}
          onOpenPostAnnouncement={() => onOpenModal('postAnnouncement')}
        />
      </div>

      {/* HR / Ops Ticket Queue */}
      <div className="hrms-card">
        <div className="card-head">
          <h3>
            <Users size={16} className="txt-green" /> Open Grievances, Laptop &amp; Access Tickets ({openTickets.length})
          </h3>
          <button type="button" className="card-link" onClick={() => onNavigate('requests')}>
            Open Request Desk
          </button>
        </div>
        {openTickets.length === 0 ? (
          <div className="admin-empty-box">All IT, Grievance, and Letter tickets are resolved.</div>
        ) : (
          openTickets.map((t) => (
            <div key={t.id} className="mgr-queue-row">
              <div>
                <strong>{t.id} · {t.subject}</strong>
                <span>{t.category} · Priority: {t.priority}</span>
              </div>
              <button type="button" className="btn-xs btn-approve" onClick={() => onResolveHrRequest(t.id, 'Resolved')}>
                <CheckCircle2 size={13} /> Resolve Ticket
              </button>
            </div>
          ))
        )}
      </div>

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
    </div>
  );
}
