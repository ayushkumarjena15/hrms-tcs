import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  Plus,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Cake,
  Award,
  Sparkles,
  FileCheck2,
  CalendarPlus,
  Send,
  Download,
  UserCog,
  Flame,
  Flag,
  Trees,
  PartyPopper,
} from 'lucide-react';
import { HrmsBadgeIcon, EmployeeAvatar, QrCodeSvg } from '../layout/BrandAssets';
import { CompanyPoliciesCard } from '../../pages/policies/PolicyCenter';
import {
  COMPANY,
  ATTENDANCE_OVERVIEW_MONTHS,
  OCTOBER_2026_DAYS,
  EMPLOYEE_DOCUMENTS,
  HOLIDAYS,
  CELEBRATIONS,
  PAYSLIPS,
} from '../../data/mockHrmsData';

function AttendanceOverviewCompact({ stats }) {
  const total = stats.present + stats.late + stats.absent + stats.weeklyOff || 1;
  const activePct = (((stats.present + stats.late) / total) * 100).toFixed(1);

  const items = [
    { key: 'present', label: 'Present', value: stats.present, cls: 'present' },
    { key: 'late', label: 'Late', value: stats.late, cls: 'late' },
    { key: 'absent', label: 'Absent', value: stats.absent, cls: 'absent' },
    { key: 'weeklyOff', label: 'W. Off', value: stats.weeklyOff, cls: 'off' },
  ];

  return (
    <div className="att-compact-overview">
      <div className="att-compact-top">
        <div className="att-total-box">
          <strong>{stats.workingDays}</strong>
          <span>Working Days</span>
        </div>
        <span className="pill-green">{activePct}% Attendance</span>
      </div>

      <div className="att-stat-chips">
        {items.map((item) => (
          <div key={item.key} className={`att-stat-chip ${item.cls}`}>
            <div className="att-chip-head">
              <i className={`att-chip-dot ${item.cls}`} />
              <strong className="att-chip-val">{item.value}</strong>
            </div>
            <span className="att-chip-lbl">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HolidayIcon({ type }) {
  if (type === 'diwali') return <Flame size={15} className="hol-ico amber" />;
  if (type === 'national') return <Flag size={15} className="hol-ico green" />;
  if (type === 'christmas') return <Trees size={15} className="hol-ico emerald" />;
  return <PartyPopper size={15} className="hol-ico blue" />;
}

export default function DashboardView({
  persona,
  punchState,
  onPunchIn,
  onPunchOut,
  leaveBalances,
  policies = [],
  announcements = [],
  onNavigate,
  onOpenApplyLeave,
  onOpenRaiseRequest,
  onOpenPayslip,
  onOpenPolicy,
  onToggleAcknowledgePolicy,
  onOpenDoc,
  onOpenAnnouncements,
  onSendWish,
  wishedIds,
}) {
  const [overviewMonth, setOverviewMonth] = useState('October 2026');
  const [calendarMonthIdx, setCalendarMonthIdx] = useState(0); // 0 = Oct 2026, 1 = Nov 2026
  const [selectedDay, setSelectedDay] = useState(28);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stats = ATTENDANCE_OVERVIEW_MONTHS[overviewMonth];

  const latestPayslip = PAYSLIPS[0];

  // Calendar setup for Oct 2026 (Thu start -> Sep 28,29,30) and Nov 2026 (Sun start -> Oct 26..31)
  const calendarMeta =
    calendarMonthIdx === 0
      ? { label: 'October 2026', shortLabel: 'Oct 2026', leadingEmpty: 3, daysCount: 31, prevDays: [28, 29, 30] }
      : { label: 'November 2026', shortLabel: 'Nov 2026', leadingEmpty: 6, daysCount: 30, prevDays: [26, 27, 28, 29, 30, 31] };

  const formattedTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return (
    <div className="dashboard-container">
      {/* Header Row */}
      <div className="dash-header">
        <div>
          <h1 className="dash-greeting">Good Morning, {persona.firstName}! 👋</h1>
          <p className="dash-subtitle">Here&apos;s what&apos;s happening in your workspace today.</p>
        </div>
        <div className="dash-header-actions">
          <button type="button" className="btn-outline" onClick={onOpenAnnouncements}>
            <Megaphone size={15} />
            <span>Announcements</span>
          </button>
          <div className="dropdown-wrap">
            <button
              type="button"
              className="btn-outline primary-outline"
              onClick={() => setQuickMenuOpen((v) => !v)}
            >
              <Plus size={15} />
              <span>Add Quick Action</span>
            </button>
            {quickMenuOpen && (
              <div className="dropdown-panel quick-action-menu">
                <button
                  type="button"
                  className="dropdown-action"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    onOpenApplyLeave();
                  }}
                >
                  <CalendarPlus size={15} /> Apply for Leave
                </button>
                <button
                  type="button"
                  className="dropdown-action"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    onOpenRaiseRequest();
                  }}
                >
                  <Send size={15} /> Raise HR Request
                </button>
                <button
                  type="button"
                  className="dropdown-action"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    if (latestPayslip) {
                      onOpenPayslip(latestPayslip);
                    } else {
                      onNavigate('payslips');
                    }
                  }}
                >
                  <Download size={15} /> View Latest Payslip
                </button>
                <button
                  type="button"
                  className="dropdown-action"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    onNavigate('personal-profile');
                  }}
                >
                  <UserCog size={15} /> Update Profile
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 1: Digital ID | Punch In/Out | Attendance Overview | Celebrations */}
      <section className="dash-row-2">
        {/* Digital ID Card */}
        <div className="hrms-card id-wrapper-card">
          <div className="card-head">
            <h3>Digital ID Card</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('digital-id')}>
              Expand
            </button>
          </div>
          <div className="digital-id-shell" onClick={() => onNavigate('digital-id')} role="button" tabIndex={0}>
            <div className="id-top-strip">
              <HrmsBadgeIcon variant="dark" size={28} />
              <div className="id-company">
                <span className="id-comp-name">{COMPANY.name}</span>
                <span className="id-comp-sub">HRMS Portal · Digital ID</span>
              </div>
            </div>
            <div className="id-inner-white">
              <div className="id-bio-row">
                <div className="id-photo-stage-wrap">
                  <EmployeeAvatar persona={persona} size={86} popOut />
                </div>
                <div className="id-bio-fields">
                  <div className="id-emp-name">{persona.name}</div>
                  <div className="id-field-lbl">Employee ID</div>
                  <div className="id-field-val">{persona.id}</div>
                  <div className="id-field-lbl">Designation</div>
                  <div className="id-field-val">{persona.designation}</div>
                  <div className="id-field-lbl">Department</div>
                  <div className="id-field-val">{persona.department}</div>
                </div>
              </div>
              <div className="id-qr-row">
                <QrCodeSvg size={44} code={persona.id} />
                <div className="id-qr-meta">
                  <span>Scan to Verify</span>
                  <span className="id-blood">Blood: {persona.bloodGroup}</span>
                </div>
              </div>
            </div>
            <div className="id-bottom-valid">Valid Till : {persona.validTill}</div>
          </div>
        </div>

        {/* Punch In / Punch Out */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Punch In / Punch Out</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('punch')}>
              View All
            </button>
          </div>

          <div className="punch-clock-strip">
            <span className="live-dot" />
            <span>{formattedTime}</span>
            <span className="clock-shift">General Shift</span>
          </div>

          <div className="punch-details">
            <div className="punch-row">
              <span>Today&apos;s Status</span>
              <strong className={punchState.isCheckedIn ? 'txt-green' : 'txt-amber'}>
                {punchState.isCheckedIn ? 'Checked In' : 'Checked Out'}
              </strong>
            </div>
            <div className="punch-row">
              <span>Check In Time</span>
              <strong>{punchState.checkInTime || '—'}</strong>
            </div>
            <div className="punch-row">
              <span>Location</span>
              <strong className="loc-val">
                <MapPin size={13} /> {persona.workLocation}
              </strong>
            </div>
          </div>

          <div className="punch-actions">
            <button
              type="button"
              className={`punch-btn punch-in ${punchState.isCheckedIn ? 'disabled-soft' : ''}`}
              onClick={onPunchIn}
              disabled={punchState.isCheckedIn}
            >
              Punch In
            </button>
            <button
              type="button"
              className={`punch-btn punch-out ${!punchState.isCheckedIn ? 'disabled-soft' : ''}`}
              onClick={onPunchOut}
              disabled={!punchState.isCheckedIn}
            >
              Punch Out
            </button>
          </div>

          <div className="punch-footer-note">
            Last Punch Out : {punchState.lastPunchOut || '—'}
          </div>
        </div>

        {/* Attendance Overview & Calendar (Combined in one card) */}
        <div className="hrms-card att-overview-cal-card">
          <div className="card-head">
            <h3>Attendance Overview</h3>
            <div className="cal-pill-nav">
              <button
                type="button"
                className="cal-nav-btn"
                onClick={() => {
                  setCalendarMonthIdx(0);
                  setOverviewMonth('October 2026');
                }}
                disabled={calendarMonthIdx === 0}
                aria-label="Previous month"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="cal-pill-label">{calendarMeta.shortLabel}</span>
              <button
                type="button"
                className="cal-nav-btn"
                onClick={() => {
                  setCalendarMonthIdx(1);
                  setOverviewMonth('November 2026');
                  setSelectedDay((d) => Math.min(d, 30));
                }}
                disabled={calendarMonthIdx === 1}
                aria-label="Next month"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <AttendanceOverviewCompact stats={stats} />

          <div className="att-in-card-cal">
            <div className="cal-grid cal-weekdays">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={`${d}-${i}`}>{d}</span>
              ))}
            </div>

            <div className="cal-grid cal-heatmap-days">
              {Array.from({ length: calendarMeta.leadingEmpty }).map((_, idx) => (
                <span key={`empty-${idx}`} className="cal-tile muted">
                  {calendarMeta.prevDays[idx] || ''}
                </span>
              ))}
              {Array.from({ length: calendarMeta.daysCount }).map((_, idx) => {
                const dayNum = idx + 1;
                const info = calendarMonthIdx === 0 ? OCTOBER_2026_DAYS[dayNum] : null;
                const status = info?.status || (dayNum % 7 === 0 ? 'weeklyOff' : 'present');
                const isSelected = dayNum === selectedDay;
                return (
                  <button
                    key={dayNum}
                    type="button"
                    className={`cal-tile ${status} ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedDay(dayNum)}
                    title={`${dayNum} ${calendarMeta.label}: ${info?.note || status}`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card-foot-center">
            <button type="button" className="card-link" onClick={() => onNavigate('attendance-calendar')}>
              View Full Calendar
            </button>
          </div>
        </div>

        {/* Celebrations */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Celebrations</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('celebrations')}>
              View All
            </button>
          </div>

          <div className="celebration-list">
            {CELEBRATIONS.length === 0 ? (
              <div className="admin-empty-box">No upcoming celebrations.</div>
            ) : (
              CELEBRATIONS.slice(0, 2).map((cel) => {
                const wished = wishedIds.includes(cel.id);
                return (
                  <div key={cel.id} className={`celebration-item ${cel.type}`}>
                    <div className="cel-top">
                      <span className="cel-badge">
                        {cel.type === 'birthday' ? <Cake size={14} /> : <Award size={14} />}
                        {cel.title}
                      </span>
                      <Sparkles size={14} className="cel-sparkle" />
                    </div>
                    <div className="cel-person-row">
                      <div
                        className="cel-avatar"
                        style={{ background: cel.avatarBg, color: cel.avatarColor }}
                      >
                        {cel.person
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </div>
                      <div className="cel-meta">
                        <div className="cel-name">{cel.person}</div>
                        <div className="cel-sub">
                          {cel.role} {cel.when !== 'Today' ? `· ${cel.when}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`wish-btn ${wished ? 'wished' : ''}`}
                        onClick={() => onSendWish(cel)}
                        disabled={wished}
                      >
                        {wished ? 'Wished ✓' : 'Wish'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Row 3: Leave Tracker | Employee Documents | Holiday Calendar */}
      <section className="dash-row-3">
        {/* Leave Tracker (2x2 Radial Balance Tiles) */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Leave Tracker</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('leave')}>
              View All
            </button>
          </div>
          <div className="leave-tile-grid">
            {leaveBalances.map((lv, idx) => {
              const palette = [
                { stroke: '#1d4ed8', soft: '#eff6ff', pillBg: '#dbeafe', text: '#1d4ed8' },
                { stroke: '#4f46e5', soft: '#eef2ff', pillBg: '#e0e7ff', text: '#4338ca' },
                { stroke: '#d97706', soft: '#fffbeb', pillBg: '#fef3c7', text: '#b45309' },
                { stroke: '#0284c7', soft: '#f0f9ff', pillBg: '#e0f2fe', text: '#0369a1' },
              ][idx % 4];
              const remaining = Math.max(0, lv.total - lv.used);
              const pctUsed = Math.min(100, (lv.used / lv.total) * 100);
              const r = 16;
              const circ = 2 * Math.PI * r;
              const dash = (pctUsed / 100) * circ;
              return (
                <button
                  key={lv.id}
                  type="button"
                  className="leave-mini-card"
                  style={{ background: palette.soft }}
                  onClick={onOpenApplyLeave}
                >
                  <div className="lmc-top">
                    <span className="lmc-code" style={{ background: palette.pillBg, color: palette.text }}>
                      {lv.code}
                    </span>
                    <svg width="40" height="40" viewBox="0 0 40 40" className="lmc-ring">
                      <circle cx="20" cy="20" r={r} fill="none" stroke="#e2e8f0" strokeWidth="4" />
                      <circle
                        cx="20"
                        cy="20"
                        r={r}
                        fill="none"
                        stroke={palette.stroke}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={`${dash} ${circ - dash}`}
                        transform="rotate(-90 20 20)"
                      />
                      <text x="20" y="23" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#13223b">
                        {Math.round(pctUsed)}%
                      </text>
                    </svg>
                  </div>
                  <div className="lmc-title">{lv.type}</div>
                  <div className="lmc-stats">
                    <strong>{remaining.toFixed(1)}d left</strong>
                    <span>{lv.used.toFixed(1)}/{lv.total.toFixed(1)}</span>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="card-foot-action">
            <button type="button" className="btn-soft-blue" onClick={onOpenApplyLeave}>
              <CalendarPlus size={14} /> Apply for Leave
            </button>
          </div>
        </div>

        {/* Employee Documents */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Employee Documents</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('documents')}>
              View All
            </button>
          </div>
          <div className="doc-list">
            {EMPLOYEE_DOCUMENTS.length === 0 ? (
              <div className="admin-empty-box">No employee documents added yet.</div>
            ) : (
              EMPLOYEE_DOCUMENTS.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  className="doc-row"
                  onClick={() => onOpenDoc(doc)}
                >
                  <span className="doc-ico" style={{ background: `${doc.color}16`, color: doc.color }}>
                    <FileCheck2 size={15} />
                  </span>
                  <span className="doc-title">{doc.title}</span>
                  <span className="doc-date">{doc.date}</span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Holiday Calendar */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Holiday Calendar</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('holidays')}>
              View All
            </button>
          </div>
          <div className="holiday-list">
            {HOLIDAYS.length === 0 ? (
              <div className="admin-empty-box">No holidays scheduled yet.</div>
            ) : (
              HOLIDAYS.slice(0, 4).map((h) => (
                <div key={h.id} className="holiday-row">
                  <span className="hol-ico-wrap">
                    <HolidayIcon type={h.icon} />
                  </span>
                  <span className="hol-name">{h.name}</span>
                  <span className="hol-date">{h.date}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Row 4: Company Policies (top 5 policies + View All) */}
      <section className="dash-row-policies">
        <CompanyPoliciesCard
          policies={policies}
          personaKey="employee"
          currentEmployeeId={persona.id}
          onOpenPolicy={onOpenPolicy}
          onToggleAcknowledge={onToggleAcknowledgePolicy}
          onViewAll={() => onNavigate('policy')}
          limit={5}
        />
      </section>

      <footer className="dash-footer">
        <span>{COMPANY.tagline}</span>
        <span className="footer-sep" />
        <a href="#policies" onClick={(e) => { e.preventDefault(); onNavigate('policy'); }}>
          {COMPANY.website}
        </a>
      </footer>
    </div>
  );
}

