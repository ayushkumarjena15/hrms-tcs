import React from 'react';
import {
  Ban,
  Shirt,
  CalendarClock,
  BookOpenCheck,
  ShieldAlert,
  Lock,
  Laptop,
  ShieldCheck,
  FileText,
  Plus,
  Pencil,
  Trash2,
  Eye,
  CheckCircle2,
  Users,
  Megaphone,
  ArrowRight,
  Upload,
} from 'lucide-react';
import { isAdminRole } from '../../data/demoAccounts';

const ICON_MAP = {
  safety: Ban,
  dress: Shirt,
  leave: CalendarClock,
  conduct: BookOpenCheck,
  harassment: ShieldAlert,
  it: Lock,
  wfh: Laptop,
};

export function PolicyIcon({ iconKey, size = 17 }) {
  const Icon = ICON_MAP[iconKey] || ShieldCheck;
  return <Icon size={size} />;
}

export function getPolicyCategoryClass(category = '') {
  const c = category.toLowerCase();
  if (c.includes('safety')) return 'cat-safety';
  if (c.includes('leave')) return 'cat-leave';
  if (c.includes('it')) return 'cat-it';
  return 'cat-conduct';
}

export function NoticeBoardCard({
  announcements = [],
  personaKey,
  onOpenAnnouncements,
  onOpenPostAnnouncement,
}) {
  return (
    <div className="hrms-card">
      <div className="card-head">
        <h3>
          <Megaphone size={16} className="txt-blue" /> Notice Board
        </h3>
        <div className="card-head-actions">
          {isAdminRole(personaKey) && onOpenPostAnnouncement && (
            <button
              type="button"
              className="btn-outline btn-xs"
              onClick={onOpenPostAnnouncement}
            >
              <Plus size={12} /> Post
            </button>
          )}
          <button type="button" className="card-link" onClick={onOpenAnnouncements}>
            View All
          </button>
        </div>
      </div>

      <div className="notice-list">
        {announcements.length === 0 ? (
          <div className="admin-empty-box">No announcements posted yet.</div>
        ) : (
          announcements.slice(0, 2).map((item) => (
            <button
              key={item.id}
              type="button"
              className="notice-item"
              onClick={onOpenAnnouncements}
            >
              <div className="notice-item-top">
                <span className="pill-blue-soft">{item.tag}</span>
                <span className="notice-date">{item.date}</span>
              </div>
              <div className="notice-title">{item.title}</div>
              <p className="notice-snippet">{item.body}</p>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

export function CompanyPoliciesCard({
  policies = [],
  personaKey = 'employee',
  currentEmployeeId = 'EMP1001',
  totalEmployeesCount = 6,
  onOpenPolicy,
  onToggleAcknowledge,
  onOpenAddPolicy,
  onEditPolicy,
  onDeletePolicy,
  onOpenAckList,
  onQuickUploadPdf,
  onViewAll,
  limit = 5,
}) {
  const isAdmin = isAdminRole(personaKey);
  const visiblePolicies = limit ? policies.slice(0, limit) : policies;
  const unacknowledgedCount = policies.filter(
    (p) => !(p.acknowledgedBy || []).includes(currentEmployeeId)
  ).length;

  return (
    <div className="hrms-card policy-board-card">
      <div className="card-head">
        <div className="policy-board-title-group">
          <h3>
            <ShieldCheck size={17} className="txt-blue" /> Company Policies
          </h3>
          {!isAdmin && unacknowledgedCount > 0 && (
            <span className="pill-amber">{unacknowledgedCount} Pending Read</span>
          )}
          {isAdmin && (
            <span className="pill-blue-soft">{policies.length} Active Policies</span>
          )}
        </div>

        <div className="card-head-actions">
          {isAdmin && onOpenAddPolicy && (
            <button type="button" className="btn-primary btn-xs-pad" onClick={onOpenAddPolicy}>
              <Plus size={13} /> Add Policy
            </button>
          )}
          <button type="button" className="card-link" onClick={onViewAll}>
            View All ({policies.length}) <ArrowRight size={12} style={{ verticalAlign: '-1px' }} />
          </button>
        </div>
      </div>

      <div className="policy-list-stack">
        {visiblePolicies.length === 0 ? (
          <div className="admin-empty-box">No company policies published yet.</div>
        ) : (
          visiblePolicies.map((pol) => {
          const ackList = pol.acknowledgedBy || [];
          const isAck = ackList.includes(currentEmployeeId);
          const catCls = getPolicyCategoryClass(pol.category);

          return (
            <div key={pol.id} className={`policy-list-row ${pol.isNew ? 'is-new' : ''}`}>
              <div className="policy-row-main">
                <span className={`policy-ico-box ${catCls}`}>
                  <PolicyIcon iconKey={pol.iconKey} size={17} />
                </span>

                <div className="policy-row-content">
                  <div className="policy-row-title-line">
                    <strong className="policy-row-title">{pol.title}</strong>
                    <span className={`policy-cat-badge ${catCls}`}>{pol.category}</span>
                    {pol.isNew && <span className="policy-new-tag">New</span>}
                    {pol.pdfName && (
                      <span className="policy-pdf-chip" title={`PDF attached: ${pol.pdfName}`}>
                        <FileText size={11} /> PDF
                      </span>
                    )}
                  </div>
                  <p className="policy-row-summary">{pol.summary}</p>
                </div>
              </div>

              <div className="policy-row-meta-actions">
                <span className="policy-updated-date">Updated: {pol.updated}</span>

                <div className="policy-row-btns">
                  <button
                    type="button"
                    className="btn-outline btn-xs"
                    onClick={() => onOpenPolicy(pol)}
                  >
                    <Eye size={12} /> View Details
                  </button>

                  {!isAdmin ? (
                    <button
                      type="button"
                      className={`ack-btn ${isAck ? 'acknowledged' : ''}`}
                      onClick={() => onToggleAcknowledge(pol.id)}
                    >
                      <CheckCircle2 size={12} />
                      <span>{isAck ? 'Acknowledged' : 'Mark as Read'}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-outline btn-xs"
                        onClick={() => onOpenAckList(pol)}
                        title="See employees who acknowledged this policy"
                      >
                        <Users size={12} /> {ackList.length}/{totalEmployeesCount}
                      </button>
                      <label className="btn-outline btn-xs pf-pdf-upload-lbl" title="Upload PDF">
                        <Upload size={12} /> PDF
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file && onQuickUploadPdf) {
                              onQuickUploadPdf(pol.id, file.name);
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn-outline btn-xs"
                        onClick={() => onEditPolicy(pol)}
                        aria-label={`Edit ${pol.title}`}
                        title="Edit policy"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        className="btn-outline btn-xs btn-danger-ghost"
                        onClick={() => onDeletePolicy(pol.id)}
                        aria-label={`Delete ${pol.title}`}
                        title="Delete policy"
                      >
                        <Trash2 size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
          })
        )}
      </div>
    </div>
  );
}
