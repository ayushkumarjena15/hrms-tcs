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
  Eye,
  UserCog,
  Flame,
  Flag,
  Trees,
  PartyPopper,
  Smartphone,
  PhoneCall,
  Droplets,
  QrCode,
  CheckCircle2,
  ShieldCheck,
  X,
  UserCheck,
} from 'lucide-react';
import { HrmsBadgeIcon, EmployeeAvatar, QrCodeSvg } from '../layout/BrandAssets';
import { CompanyPoliciesCard } from '../../pages/policies/PolicyCenter';
import {
  COMPANY,
  ATTENDANCE_OVERVIEW_MONTHS,
  ATTENDANCE_CALENDAR_OCT,
  EMPLOYEE_DOCUMENTS,
  EMPLOYEE_PROFILE,
  PAYSLIP_DATA,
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
          <strong>{stats.workingDays || 23}</strong>
          <span>Working Days · {stats.avgHours}</span>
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

function HolidayMiniIcon({ type }) {
  if (type === 'diwali') return <Flame size={15} className="hol-ico amber" />;
  if (type === 'national') return <Flag size={15} className="hol-ico green" />;
  if (type === 'christmas') return <Trees size={15} className="hol-ico emerald" />;
  return <PartyPopper size={15} className="hol-ico blue" />;
}

export default function DashboardView({
  persona,
  personaKey = 'employee',
  currentEmployeeId = 'EMP1001',
  employees = [],
  punchState,
  onTogglePunch,
  onNavigate,
  leaveBalances = [],
  holidays = [],
  celebrations = [],
  onWish,
  announcements = [],
  policies = [],
  mobileVerified = false,
  onVerifyMobileDevice,
  onOpenPolicy,
  onToggleAcknowledgePolicy,
  onOpenAddPolicy,
  onEditPolicy,
  onDeletePolicy,
  onOpenAckList,
  onQuickUploadPdf,
  onOpenModal,
}) {
  // 3-Month Attendance Overview cycling (0=Aug, 1=Sep, 2=Oct)
  const [monthIdx, setMonthIdx] = useState(2);
  const [selectedDay, setSelectedDay] = useState(28);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [showMobileQrModal, setShowMobileQrModal] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stats = ATTENDANCE_OVERVIEW_MONTHS[monthIdx] || ATTENDANCE_OVERVIEW_MONTHS[2];

  const calendarMeta =
    monthIdx === 0
      ? { label: 'August 2026', shortLabel: 'Aug 2026', leadingEmpty: 5, daysCount: 31, prevDays: [27, 28, 29, 30, 31] }
      : monthIdx === 1
      ? { label: 'September 2026', shortLabel: 'Sep 2026', leadingEmpty: 1, daysCount: 30, prevDays: [31] }
      : { label: 'October 2026', shortLabel: 'Oct 2026', leadingEmpty: 3, daysCount: 31, prevDays: [28, 29, 30] };

  const formattedTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const empIdDisplay = persona.employeeId || persona.id || EMPLOYEE_PROFILE.empId;
  const firstName = persona.firstName || (persona.name || 'Ayush').split(' ')[0];

  return (
    <div className="dashboard-container">
      {/* Crisp Original Header Row */}
      <div className="dash-header">
        <div>
          <h1 className="dash-greeting">Good Morning, {firstName}!</h1>
          <p className="dash-subtitle">Here&apos;s what&apos;s happening in your workspace today.</p>
        </div>
        <div className="dash-header-actions">
          <button type="button" className="btn-outline" onClick={() => onOpenModal('announcements')}>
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
                    onOpenModal('applyLeave');
                  }}
                >
                  <CalendarPlus size={15} /> Apply for Leave
                </button>
                <button
                  type="button"
                  className="dropdown-action"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    onOpenModal('raiseRequest');
                  }}
                >
                  <Send size={15} /> Grievance / HR / IT Request
                </button>
                <button
                  type="button"
                  className="dropdown-action"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    onOpenModal('payslip');
                  }}
                >
                  <Eye size={15} /> View Latest Payslip (View-Only)
                </button>
                <button
                  type="button"
                  className="dropdown-action"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setShowMobileQrModal(true);
                  }}
                >
                  <QrCode size={15} /> Scan Mobile QR Verification
                </button>
                <button
                  type="button"
                  className="dropdown-action"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    onNavigate('profile');
                  }}
                >
                  <UserCog size={15} /> Update Profile
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 1 (4-Column Signature Row): Digital ID | Punch In/Out | Attendance Overview + Calendar | Celebrations */}
      <section className="dash-row-2">
        {/* 1. Digital ID Card + Mobile QR Verify + Separate Emergency No & Blood Group */}
        <div className="hrms-card id-wrapper-card">
          <div className="card-head">
            <h3>Digital ID Card</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('digital-id')}>
              Mobile App
            </button>
          </div>
          <div className="digital-id-shell">
            <div className="id-top-strip">
              <HrmsBadgeIcon variant="dark" size={26} />
              <div className="id-company">
                <span className="id-comp-name">{COMPANY.name}</span>
                <span className="id-comp-sub">
                  {mobileVerified ? 'Mobile App Verified ✓' : 'Scan QR for Mobile App'}
                </span>
              </div>
            </div>
            <div className="id-inner-white">
              <div className="id-bio-row">
                <div className="id-photo-stage-wrap">
                  <EmployeeAvatar persona={persona} size={82} popOut />
                </div>
                <div className="id-bio-fields">
                  <div className="id-emp-name">{persona.name}</div>
                  <div className="id-field-lbl">Employee ID</div>
                  <div className="id-field-val">{empIdDisplay}</div>
                  <div className="id-field-lbl">Designation</div>
                  <div className="id-field-val">{persona.designation}</div>
                  <div className="id-field-lbl">Department</div>
                  <div className="id-field-val">{persona.department}</div>
                </div>
              </div>

              {/* Separate Emergency Number & Separate Blood Group */}
              <div className="id-vitals-bar">
                <span className="id-vital-pill emergency">
                  <PhoneCall size={11} /> Emg: {persona.emergencyNumber || EMPLOYEE_PROFILE.emergencyNumber}
                </span>
                <span className="id-vital-pill blood">
                  <Droplets size={11} /> Blood: {persona.bloodGroup || EMPLOYEE_PROFILE.bloodGroup}
                </span>
              </div>

              <button
                type="button"
                className="id-qr-row id-qr-clickable"
                onClick={() => setShowMobileQrModal(true)}
                title="Scan Employee Card for Mobile Verification"
              >
                <QrCodeSvg size={42} code={empIdDisplay} />
                <div className="id-qr-meta">
                  <strong>
                    <QrCode size={12} /> Scan Mobile QR
                  </strong>
                  <span>{mobileVerified ? 'Device Linked · App Enabled' : 'Verify Mobile Application'}</span>
                </div>
              </button>
            </div>
            <div className="id-bottom-valid">Valid Till : {persona.validTill || 'Dec 2028'}</div>
          </div>
        </div>

        {/* 2. Punch In / Punch Out with Live Clock */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Punch In / Punch Out</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('attendance')}>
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
                <MapPin size={13} /> {persona.workLocation || EMPLOYEE_PROFILE.location}
              </strong>
            </div>
          </div>

          <div className="punch-actions">
            <button
              type="button"
              className={`punch-btn punch-in ${punchState.isCheckedIn ? 'disabled-soft' : ''}`}
              onClick={() => onTogglePunch('Gurugram Office')}
              disabled={punchState.isCheckedIn}
            >
              Punch In
            </button>
            <button
              type="button"
              className={`punch-btn punch-out ${!punchState.isCheckedIn ? 'disabled-soft' : ''}`}
              onClick={() => onTogglePunch('Gurugram Office')}
              disabled={!punchState.isCheckedIn}
            >
              Punch Out
            </button>
          </div>

          <div className="punch-footer-note">
            Last Punch Out : {punchState.lastPunchOut || '—'}
          </div>
        </div>

        {/* 3. Attendance Overview (3-Month Data) & Embedded Calendar */}
        <div className="hrms-card att-overview-cal-card">
          <div className="card-head">
            <h3>Attendance Overview</h3>
            <div className="cal-pill-nav">
              <button
                type="button"
                className="cal-nav-btn"
                onClick={() => setMonthIdx((m) => Math.max(0, m - 1))}
                disabled={monthIdx === 0}
                aria-label="Previous month"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="cal-pill-label">{calendarMeta.shortLabel}</span>
              <button
                type="button"
                className="cal-nav-btn"
                onClick={() => setMonthIdx((m) => Math.min(2, m + 1))}
                disabled={monthIdx === 2}
                aria-label="Next month"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* 3-Month Quick Pill Strip (Aug / Sep / Oct) */}
          <div className="att-3m-tabs">
            {ATTENDANCE_OVERVIEW_MONTHS.map((m, i) => (
              <button
                key={m.key}
                type="button"
                className={`att-3m-pill ${monthIdx === i ? 'active' : ''}`}
                onClick={() => setMonthIdx(i)}
              >
                {m.shortLabel}
              </button>
            ))}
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
                const info = ATTENDANCE_CALENDAR_OCT.find((c) => c.day === dayNum);
                const status =
                  info?.status === 'weekoff'
                    ? 'weeklyOff'
                    : info?.status || (dayNum % 7 === 0 ? 'weeklyOff' : 'present');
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
            <button
              type="button"
              className="card-link"
              onClick={() => onNavigate('attendance', 'view-all')}
            >
              View Full Calendar
            </button>
          </div>
        </div>

        {/* 4. Celebrations: Manager Birthday + Reportees reporting to Manager */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Celebrations</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('celebrations')}>
              View All
            </button>
          </div>

          <div className="celebration-list">
            {celebrations.slice(0, 3).map((cel) => (
              <div
                key={cel.id}
                className={`celebration-item ${cel.isManager ? 'birthday manager-highlight' : 'anniversary'}`}
              >
                <div className="cel-top">
                  <span className="cel-badge">
                    {cel.isManager ? <UserCheck size={13} /> : cel.category.includes('Birthday') ? <Cake size={13} /> : <Award size={13} />}
                    {cel.category}
                  </span>
                  <Sparkles size={13} className="cel-sparkle" />
                </div>
                <div className="cel-person-row">
                  <div className="cel-avatar" style={{ background: `${cel.color}20`, color: cel.color }}>
                    {cel.initials}
                  </div>
                  <div className="cel-meta">
                    <div className="cel-name">{cel.name}</div>
                    <div className="cel-sub">
                      {cel.role} · {cel.date}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`wish-btn ${cel.wished ? 'wished' : ''}`}
                    onClick={() => onWish(cel.id)}
                    disabled={cel.wished}
                  >
                    {cel.wished ? 'Wished ✓' : 'Wish'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Row 2 (3-Column Row): Leave Tracker Rings | Employee Documents (View Only) | Holiday Calendar */}
      <section className="dash-row-3">
        <div className="hrms-card">
          <div className="card-head">
            <h3>Leave Tracker</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('leaves')}>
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
              const totalWithCf = Number(lv.total) + Number(lv.carryForward || 0);
              const remaining = Math.max(0, totalWithCf - Number(lv.used));
              const pctUsed = Math.min(100, (Number(lv.used) / Math.max(1, totalWithCf)) * 100);
              const r = 16;
              const circ = 2 * Math.PI * r;
              const dash = (pctUsed / 100) * circ;
              return (
                <button
                  key={lv.id}
                  type="button"
                  className="leave-mini-card"
                  style={{ background: palette.soft }}
                  onClick={() => onOpenModal('applyLeave')}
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
                    <span>{Number(lv.used).toFixed(1)}/{totalWithCf.toFixed(1)}</span>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="card-foot-action">
            <button type="button" className="btn-soft-blue" onClick={() => onOpenModal('applyLeave')}>
              <CalendarPlus size={14} /> Apply for Leave
            </button>
          </div>
        </div>

        {/* Employee Documents (View-Only, Web Downloads Disabled) */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Employee Documents (View-Only)</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('documents')}>
              View All
            </button>
          </div>
          <div className="doc-list">
            {EMPLOYEE_DOCUMENTS.map((doc) => (
              <button
                key={doc.id}
                type="button"
                className="doc-row"
                onClick={() => onOpenModal('docPreview', doc)}
              >
                <span className="doc-ico" style={{ background: `${doc.color}16`, color: doc.color }}>
                  <FileCheck2 size={15} />
                </span>
                <span className="doc-title">{doc.title}</span>
                <span className="doc-date">View Only</span>
              </button>
            ))}
          </div>
          <div className="card-foot-action">
            <button type="button" className="btn-soft-blue" onClick={() => onOpenModal('payslip')}>
              <Eye size={14} /> View Oct Payroll (₹ {PAYSLIP_DATA.netPay.toLocaleString('en-IN')})
            </button>
          </div>
        </div>

        {/* Location-wise Holiday Calendar */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Holiday Calendar</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('leaves', 'holidays')}>
              All Holidays
            </button>
          </div>
          <div className="holiday-list">
            {holidays.slice(0, 4).map((h) => (
              <div key={h.id} className="holiday-row">
                <span className="hol-ico-wrap">
                  <HolidayMiniIcon type={h.icon} />
                </span>
                <span className="hol-name">
                  {h.name}
                  <small className="hol-sub-city">{h.city || 'All Cities'}</small>
                </span>
                <span className={h.type === 'Optional' ? 'pill-amber' : 'pill-green'}>
                  {h.date}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Row 3: Company Policies + Notice Board */}
      <section className="dash-row-policies">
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

      <footer className="dash-footer">
        <span>{COMPANY.tagline}</span>
        <span className="footer-sep" />
        <a href="#policies" onClick={(e) => { e.preventDefault(); onNavigate('policies'); }}>
          {COMPANY.website}
        </a>
      </footer>

      {/* Mobile QR Verification Modal */}
      {showMobileQrModal && (
        <div className="modal-backdrop" onClick={() => setShowMobileQrModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="modal-title-wrap">
                <Smartphone size={18} className="txt-blue" />
                <h3>Mobile Application &amp; QR Verification</h3>
              </div>
              <button type="button" className="icon-btn-sm" onClick={() => setShowMobileQrModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="mobile-scan-modal-body">
              <QrCodeSvg size={142} code={empIdDisplay} />
              <div className="mobile-scan-details">
                <strong>Scan with Trusent Mobile App</strong>
                <p className="muted-sm">
                  Employee: <b>{persona.name}</b> ({empIdDisplay})<br />
                  Emergency: <b>{persona.emergencyNumber || EMPLOYEE_PROFILE.emergencyNumber}</b> · Blood:{' '}
                  <b>{persona.bloodGroup || EMPLOYEE_PROFILE.bloodGroup}</b>
                </p>
                <div className="mobile-scan-security-note">
                  <ShieldCheck size={15} />
                  <span>
                    Links your verified smartphone for offline Payslip &amp; ID PDF downloads (strictly blocked on web).
                  </span>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-outline" onClick={() => setShowMobileQrModal(false)}>
                Close
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onVerifyMobileDevice?.();
                  setShowMobileQrModal(false);
                }}
              >
                <CheckCircle2 size={15} /> Complete Mobile QR Verification
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
