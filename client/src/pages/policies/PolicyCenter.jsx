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
  Clock,
  Users,
  Megaphone,
  ArrowRight,
  Upload,
} from 'lucide-react';
import { isAdminRole } from '../../data/roles';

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

const DEFAULT_NOTICE_TICKERS = [
  { id: 'tk-smoke', emoji: '🚭', text: 'No smoking', imageUrl: '/notices/no-smoking.webp', tone: 'safety', matchTitle: 'No Smoking' },
  { id: 'tk-tobacco', emoji: '🚫', text: 'No tobacco gutka or paan', imageUrl: '/notices/no-tobacco.webp', tone: 'safety', matchTitle: 'No Smoking' },
  { id: 'tk-spit', emoji: '🚯', text: 'No spitting', imageUrl: '/notices/no-spitting.webp', tone: 'safety', matchTitle: 'No Smoking' },
  { id: 'tk-alcohol', emoji: '⛔', text: 'No alcohol or drugs', imageUrl: '/notices/no-alcohol-drugs.webp', tone: 'safety', matchTitle: 'Code of Conduct' },
  { id: 'tk-id', emoji: '🪪', text: 'Wear your ID card', imageUrl: '/notices/wear-id-card.webp', tone: 'conduct', matchTitle: 'Dress Code' },
  { id: 'tk-time', emoji: '⏰', text: 'Be on time', imageUrl: '/notices/be-on-time.webp', tone: 'leave', matchTitle: 'Attendance and Leave' },
  { id: 'tk-att', emoji: '✅', text: 'Mark attendance daily', imageUrl: '/notices/attendance-daily.webp', tone: 'leave', matchTitle: 'Attendance and Leave' },
  { id: 'tk-dress', emoji: '👔', text: 'Follow dress code', imageUrl: '/notices/dress-code.webp', tone: 'conduct', matchTitle: 'Dress Code' },
  { id: 'tk-harass', emoji: '🛡️', text: 'No harassment or discrimination', imageUrl: '/notices/no-harassment.webp', tone: 'harassment', matchTitle: 'Anti Harassment' },
  { id: 'tk-clean', emoji: '🧹', text: 'Keep office clean', imageUrl: '/notices/keep-office-clean.webp', tone: 'conduct', matchTitle: 'Code of Conduct' },
  { id: 'tk-save', emoji: '💡', text: 'Save electricity and water', imageUrl: '/notices/save-electricity-water.webp', tone: 'leave', matchTitle: 'Code of Conduct' },
  { id: 'tk-data', emoji: '🔐', text: 'Keep office data and passwords private', imageUrl: '/notices/data-privacy.webp', tone: 'it', matchTitle: 'IT and Data Security' },
];

const STANDARD_POLICY_TITLES = new Set([
  'no smoking',
  'work from home',
  'it and data security',
  'attendance and leave',
  'code of conduct',
  'anti harassment',
  'dress code',
]);

const ICON_EMOJI_MAP = {
  safety: '🚭',
  dress: '👔',
  leave: '⏰',
  conduct: '🤝',
  harassment: '🛡️',
  it: '🔐',
  wfh: '🏡',
};

export function NoticeBoardCard({
  announcements = [],
  policies = [],
  personaKey,
  onOpenPolicy,
  onOpenAnnouncements,
  onOpenPostAnnouncement,
}) {
  const isAdmin = isAdminRole(personaKey);

  const extraPolicyTickers = (policies || [])
    .filter((p) => p?.title && !STANDARD_POLICY_TITLES.has(p.title.toLowerCase()))
    .map((p) => ({
      id: `tk-pol-${p.id}`,
      emoji: ICON_EMOJI_MAP[p.iconKey] || '📌',
      text: p.title,
      tone: p.category?.toLowerCase() || 'conduct',
      policy: p,
    }));

  const uploadedNoticeTickers = (announcements || [])
    .filter((a) => Boolean(a?.imageUrl))
    .map((a) => ({
      id: `tk-ann-${a.id}`,
      emoji: '📣',
      text: a.title,
      imageUrl: a.imageUrl,
      tone: 'conduct',
      isAnnouncement: true,
    }));

  const tickerItems = [
    ...uploadedNoticeTickers,
    ...DEFAULT_NOTICE_TICKERS.map((t) => ({
      ...t,
      policy: (policies || []).find((p) => p.title?.toLowerCase() === t.matchTitle.toLowerCase()) || null,
    })),
    ...extraPolicyTickers,
  ];

  const handleTickerClick = (item) => {
    if (item.policy && onOpenPolicy) {
      onOpenPolicy(item.policy);
    } else {
      onOpenAnnouncements?.();
    }
  };

  return (
    <div className="hrms-card notice-board-card">
      <div className="card-head">
        <h3>
          <Megaphone size={16} className="txt-blue" /> Notice Board
        </h3>
        <div className="card-head-actions">
          {isAdmin && onOpenPostAnnouncement && (
            <button
              type="button"
              className="btn-outline btn-xs"
              onClick={onOpenPostAnnouncement}
            >
              <Upload size={12} /> Upload Notice
            </button>
          )}
          <button type="button" className="card-link" onClick={onOpenAnnouncements}>
            View All ({announcements.length})
          </button>
        </div>
      </div>

      {/* Slow Left-to-Right Scrolling Workplace Poster Images */}
      <div
        className="notice-marquee-box notice-poster-marquee"
        aria-label="Scrolling workplace policy notice posters"
        title="Hover to pause · Click any notice poster to view policy"
      >
        <div className="notice-marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} className="notice-marquee-group" aria-hidden={dup === 1}>
              {tickerItems.map((item) => (
                <button
                  key={`${dup}-${item.id}`}
                  type="button"
                  tabIndex={dup === 1 ? -1 : 0}
                  className={`notice-poster-card tone-${item.tone}`}
                  onClick={() => handleTickerClick(item)}
                >
                  <div className="notice-poster-img-wrap">
                    {/* Seen until the picture has loaded, and if there is none. */}
                    <span className="notice-poster-fallback" aria-hidden="true">
                      {item.emoji}
                    </span>
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="notice-poster-img"
                        decoding="async"
                        onLoad={(e) => e.currentTarget.classList.add('loaded')}
                      />
                    )}
                  </div>
                  <div className="notice-poster-caption">
                    <span className="notice-ticker-emoji" aria-hidden="true">{item.emoji}</span>
                    <span>{item.text}</span>
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CompanyPoliciesCard({
  policies = [],
  personaKey = 'employee',
  currentEmployeeId = '',
  totalEmployeesCount = 6,
  onOpenPolicy,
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
            <ShieldCheck size={17} className="txt-blue" /> Company Rules &amp; Policies
          </h3>
          {!isAdmin && policies.length > 0 && (
            unacknowledgedCount > 0 ? (
              <span className="pill-amber">{unacknowledgedCount} Pending Read</span>
            ) : (
              <span className="pill-green">All Read ✓</span>
            )
          )}
          {isAdmin && (
            <span className="pill-blue-soft">{policies.length} Active Rules</span>
          )}
        </div>

        <div className="card-head-actions">
          {isAdmin && onOpenAddPolicy && (
            <button type="button" className="btn-primary btn-xs-pad" onClick={onOpenAddPolicy}>
              <Plus size={13} /> Add Rule / Policy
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
                    <span
                      className={`ack-status ${isAck ? 'is-read' : 'not-read'}`}
                      title={
                        isAck
                          ? 'Read & verified — you confirmed that you read this policy'
                          : 'Status only — click View Details to read and verify'
                      }
                    >
                      {isAck ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                      {isAck ? 'Read' : 'Not Read'}
                    </span>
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
