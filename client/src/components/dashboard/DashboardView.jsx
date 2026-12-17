import React, { useState } from 'react';
import {
  LogIn,
  LogOut,
  MapPin,
  Clock,
  CalendarDays,
  Heart,
  Sparkles,
  Wallet,
  CalendarPlus,
  Send,
  Eye,
  QrCode,
  Smartphone,
  PhoneCall,
  Droplets,
  CheckCircle2,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ATTENDANCE_CALENDAR_OCT,
  ATTENDANCE_OVERVIEW_MONTHS,
  EMPLOYEE_PROFILE,
  PAYSLIP_DATA,
  QUICK_LINKS,
} from '../../data/mockHrmsData';
import { formatINR } from '../../pages/finance/FinancePages';
import { CompanyPoliciesCard, NoticeBoardCard } from '../../pages/policies/PolicyCenter';
import { BrandLogo, EmployeeAvatar, HolidayIcon, QrCodeGraphic } from '../layout/BrandAssets';

function statusClass(status) {
  if (status === 'present') return 'cal-present';
  if (status === 'late') return 'cal-late';
  if (status === 'absent') return 'cal-absent';
  if (status === 'leave') return 'cal-leave';
  if (status === 'holiday') return 'cal-holiday';
  return 'cal-off';
}

export default function DashboardView({
  persona,
  personaKey,
  currentEmployeeId = 'EMP1001',
  employees = [],
  punchState,
  onTogglePunch,
  onPunchLogOpen,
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
  const [selectedOverviewMonth, setSelectedOverviewMonth] = useState('oct');
  const [selectedDay, setSelectedDay] = useState(
    ATTENDANCE_CALENDAR_OCT.find((d) => d.day === 28)
  );
  const [showMobileScanner, setShowMobileScanner] = useState(false);

  const activeMonthStats =
    ATTENDANCE_OVERVIEW_MONTHS.find((m) => m.key === selectedOverviewMonth) ||
    ATTENDANCE_OVERVIEW_MONTHS[2];

  const handleQuickAction = (action) => {
    if (action === 'leave') onOpenModal('applyLeave');
    else if (action === 'request') onOpenModal('raiseRequest');
    else if (action === 'payslip') onOpenModal('payslip');
    else if (action === 'mobileVerify') setShowMobileScanner(true);
  };

  const renderQuickIcon = (icon) => {
    if (icon === 'calendar') return <CalendarPlus size={18} />;
    if (icon === 'send') return <Send size={18} />;
    if (icon === 'eye') return <Eye size={18} />;
    return <QrCode size={18} />;
  };

  const totalRemainingLeave = leaveBalances.reduce(
    (s, b) => s + Math.max(0, Number(b.total) + Number(b.carryForward || 0) - Number(b.used)),
    0
  );

  const managerCeleb = celebrations.find((c) => c.isManager);
  const reporteeCelebs = celebrations.filter((c) => !c.isManager);

  return (
    <div className="dashboard-grid">
      <section className="dash-row-1">
        {/* Employee Card + Scan QR + Mobile App + Emergency No + Separate Blood Group */}
        <div className="hrms-card employee-card">
          <div className="emp-card-banner">
            <BrandLogo size="sm" />
            <div className="emp-badge-chip">{persona.designation}</div>
          </div>

          <div className="emp-card-profile">
            <EmployeeAvatar persona={persona} size={68} animated popOut />
            <div className="emp-card-identity">
              <h2>{persona.name}</h2>
              <p>
                {persona.employeeId || EMPLOYEE_PROFILE.empId} · {persona.department}
              </p>
              <div className="emp-card-tags">
                <span className="pill-green-soft">
                  <MapPin size={12} /> {EMPLOYEE_PROFILE.location}
                </span>
                <span className={`pill-${mobileVerified ? 'green-soft' : 'amber'}`}>
                  <Smartphone size={12} /> {mobileVerified ? 'Mobile App Verified' : 'Mobile Pending'}
                </span>
              </div>
            </div>
          </div>

          {/* Dedicated Emergency Number & Separate Blood Group strip */}
          <div className="emp-vital-strip">
            <div className="emp-vital-box emergency">
              <span className="emp-vital-label">
                <PhoneCall size={13} /> Emergency No.
              </span>
              <strong>{persona.emergencyNumber || EMPLOYEE_PROFILE.emergencyNumber}</strong>
            </div>
            <div className="emp-vital-box blood">
              <span className="emp-vital-label">
                <Droplets size={13} /> Blood Group
              </span>
              <strong className="blood-badge">{persona.bloodGroup || EMPLOYEE_PROFILE.bloodGroup}</strong>
            </div>
          </div>

          {/* Scan for Mobile Verification & Mobile App CTA */}
          <div className="emp-mobile-scan-bar">
            <button
              type="button"
              className="emp-qr-mini-btn"
              onClick={() => setShowMobileScanner(true)}
              title="Scan QR with Trusent Mobile App"
            >
              <QrCodeGraphic size={44} />
              <div>
                <strong>
                  <QrCode size={13} /> Scan Employee Card QR
                </strong>
                <span>For Mobile App Verification &amp; Offline PDF Access</span>
              </div>
            </button>
            <button
              type="button"
              className="btn-outline btn-xs"
              onClick={() => onNavigate('digital-id')}
            >
              <Smartphone size={13} /> Digital ID &amp; App
            </button>
          </div>

          <div className="emp-punch-panel">
            <div className="punch-times">
              <div>
                <span className="muted-xs">Status</span>
                <strong className={punchState.isCheckedIn ? 'txt-green' : 'txt-amber'}>
                  {punchState.isCheckedIn ? 'Checked In' : 'Checked Out'}
                </strong>
              </div>
              <div>
                <span className="muted-xs">Check-In</span>
                <strong>{punchState.checkInTime || '—'}</strong>
              </div>
              <div>
                <span className="muted-xs">Worked</span>
                <strong>{punchState.totalHours || '06h 14m'}</strong>
              </div>
            </div>

            <div className="punch-actions">
              <button
                type="button"
                className={punchState.isCheckedIn ? 'btn-checkout' : 'btn-checkin'}
                onClick={() => onTogglePunch('Gurugram Office')}
              >
                {punchState.isCheckedIn ? (
                  <>
                    <LogOut size={15} /> Check Out
                  </>
                ) : (
                  <>
                    <LogIn size={15} /> Check In
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn-outline btn-xs-pad"
                onClick={onPunchLogOpen}
              >
                <Clock size={14} /> Punch Log
              </button>
            </div>
          </div>
        </div>

        {/* Combined Attendance Overview (3 Months Data) + Calendar + View Full Calendar */}
        <div className="hrms-card combined-attendance-card">
          <div className="card-head">
            <h3>
              <CalendarDays size={16} className="txt-blue" /> Attendance Overview (3-Month View) &amp; Calendar
            </h3>
            <div className="card-head-actions">
              <button
                type="button"
                className="btn-outline btn-xs"
                onClick={() => onNavigate('attendance', 'view-all')}
              >
                View Full Calendar &rarr;
              </button>
            </div>
          </div>

          {/* 3 Months Data Switcher Strip */}
          <div className="three-month-strip">
            {ATTENDANCE_OVERVIEW_MONTHS.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`three-month-pill ${selectedOverviewMonth === m.key ? 'active' : ''}`}
                onClick={() => setSelectedOverviewMonth(m.key)}
              >
                <strong>{m.shortLabel}</strong>
                <span>
                  {m.present}P · {m.late}L · {m.absent}A · {m.avgHours}
                </span>
              </button>
            ))}
          </div>

          <div className="combined-att-grid">
            <div className="combined-att-bars">
              <div className="combined-subhead">
                <strong>{activeMonthStats.month}</strong>
                <span className="muted-xs">Avg {activeMonthStats.avgHours} / day</span>
              </div>

              <div className="att-bar-row">
                <span>Present</span>
                <div className="att-track">
                  <div className="att-fill green" style={{ width: `${(activeMonthStats.present / 24) * 100}%` }} />
                </div>
                <strong>{activeMonthStats.present}d</strong>
              </div>
              <div className="att-bar-row">
                <span>Leave</span>
                <div className="att-track">
                  <div className="att-fill blue" style={{ width: `${(activeMonthStats.leave / 24) * 100}%` }} />
                </div>
                <strong>{activeMonthStats.leave}d</strong>
              </div>
              <div className="att-bar-row">
                <span>Late</span>
                <div className="att-track">
                  <div className="att-fill amber" style={{ width: `${Math.max(8, (activeMonthStats.late / 24) * 100)}%` }} />
                </div>
                <strong>{activeMonthStats.late}d</strong>
              </div>
              <div className="att-bar-row">
                <span>Absent</span>
                <div className="att-track">
                  <div className="att-fill red" style={{ width: `${Math.max(4, (activeMonthStats.absent / 24) * 100)}%` }} />
                </div>
                <strong>{activeMonthStats.absent}d</strong>
              </div>
              <div className="att-bar-row">
                <span>Week Off / Hol</span>
                <div className="att-track">
                  <div className="att-fill slate" style={{ width: `${((activeMonthStats.weekOff + activeMonthStats.holiday) / 24) * 100}%` }} />
                </div>
                <strong>{activeMonthStats.weekOff + activeMonthStats.holiday}d</strong>
              </div>

              {selectedDay && (
                <div className="selected-day-inline-strip">
                  <strong>{selectedDay.day} Oct:</strong> {selectedDay.note} ({selectedDay.hours})
                </div>
              )}
            </div>

            <div className="mini-calendar-box">
              <div className="cal-weekdays">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <span key={i}>{d}</span>
                ))}
              </div>
              <div className="cal-days-grid">
                {[1, 2, 3, 4].map((empty) => (
                  <span key={`e-${empty}`} className="cal-empty" />
                ))}
                {ATTENDANCE_CALENDAR_OCT.map((cell) => (
                  <button
                    key={cell.day}
                    type="button"
                    className={`cal-day ${statusClass(cell.status)} ${selectedDay?.day === cell.day ? 'selected' : ''}`}
                    onClick={() => setSelectedDay(cell)}
                    title={`${cell.day} Oct — ${cell.note}`}
                  >
                    {cell.day}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Leaves, Manager & Reportee Celebrations, Location Holidays */}
      <section className="dash-row-2">
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <CalendarPlus size={16} className="txt-blue" /> Leave Summary
            </h3>
            <button type="button" className="card-link" onClick={() => onNavigate('leaves')}>
              Tracker ({totalRemainingLeave.toFixed(1)}d Left)
            </button>
          </div>
          <div className="leave-mini-list">
            {leaveBalances.slice(0, 3).map((b) => {
              const avail = Math.max(0, Number(b.total) + Number(b.carryForward || 0) - Number(b.used));
              return (
                <div key={b.id} className="leave-mini-row">
                  <div>
                    <strong>{b.type}</strong>
                    <span className="muted-xs">
                      Credited: {b.total}d · CF: {b.carryForward || 0}d · Used: {b.used}d
                    </span>
                  </div>
                  <span className="pill-green-soft">{avail.toFixed(1)} left</span>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className="btn-primary btn-full"
            onClick={() => onOpenModal('applyLeave')}
          >
            + Apply Leave (Shows Approvers)
          </button>
        </div>

        {/* Celebrations: Manager Birthday + Reportees reporting to Manager */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <Sparkles size={16} className="txt-amber" /> Celebrations (Manager &amp; Team)
            </h3>
            <button type="button" className="card-link" onClick={() => onNavigate('celebrations')}>
              View All
            </button>
          </div>

          {managerCeleb && (
            <div className="celeb-manager-highlight">
              <div className="celeb-avatar" style={{ background: managerCeleb.color }}>
                {managerCeleb.initials}
              </div>
              <div className="celeb-info">
                <div className="celeb-badge-line">
                  <span className="pill-blue-soft">
                    <UserCheck size={11} /> Manager Birthday
                  </span>
                  <span className="muted-xs">{managerCeleb.date}</span>
                </div>
                <strong>{managerCeleb.name}</strong>
                <span>{managerCeleb.event}</span>
              </div>
              <button
                type="button"
                className={`wish-btn ${managerCeleb.wished ? 'sent' : ''}`}
                disabled={managerCeleb.wished}
                onClick={() => onWish(managerCeleb.id)}
              >
                <Heart size={13} /> {managerCeleb.wished ? 'Sent' : 'Wish'}
              </button>
            </div>
          )}

          <div className="celeb-list">
            {reporteeCelebs.slice(0, 2).map((c) => (
              <div key={c.id} className="celeb-row">
                <div className="celeb-avatar sm" style={{ background: c.color }}>
                  {c.initials}
                </div>
                <div className="celeb-info">
                  <strong>{c.name}</strong>
                  <span>{c.role} · {c.date}</span>
                </div>
                <button
                  type="button"
                  className={`wish-btn ${c.wished ? 'sent' : ''}`}
                  disabled={c.wished}
                  onClick={() => onWish(c.id)}
                >
                  <Heart size={12} /> {c.wished ? 'Sent' : 'Wish'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <CalendarDays size={16} className="txt-green" /> Location Holidays
            </h3>
            <button type="button" className="card-link" onClick={() => onNavigate('leaves', 'holidays')}>
              All Holidays
            </button>
          </div>
          <div className="holiday-peek-list">
            {holidays.slice(0, 3).map((h) => (
              <div key={h.id} className="holiday-peek-row">
                <HolidayIcon type={h.icon} />
                <div className="holiday-peek-info">
                  <strong>{h.name}</strong>
                  <span>
                    {h.date} · {h.city || 'All Cities'}
                  </span>
                </div>
                <span className={h.type === 'Optional' ? 'pill-amber' : 'pill-green-soft'}>
                  {h.type || 'Fixed'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Row 3: Notice Board, Payroll Summary (View-Only), Quick Links */}
      <section className="dash-row-3">
        <NoticeBoardCard
          announcements={announcements}
          personaKey={personaKey}
          onOpenAnnouncements={() => onOpenModal('announcements')}
          onOpenPostAnnouncement={() => onOpenModal('postAnnouncement')}
        />

        <div className="hrms-card payroll-peek-card">
          <div className="card-head">
            <h3>
              <Wallet size={16} className="txt-blue" /> Payroll Summary
            </h3>
            <button type="button" className="card-link" onClick={() => onNavigate('payroll')}>
              Open Payroll Suite
            </button>
          </div>
          <div className="payroll-peek-body">
            <div>
              <span className="muted-xs">{PAYSLIP_DATA.month} Net Salary</span>
              <div className="payroll-net">{formatINR(PAYSLIP_DATA.netPay)}</div>
            </div>
            <div className="payroll-ctc-col">
              <span className="muted-xs">Annual CTC</span>
              <strong>{formatINR(PAYSLIP_DATA.ctcAnnual)}</strong>
            </div>
          </div>
          <div className="payroll-peek-foot">
            <button type="button" className="card-link" onClick={() => onOpenModal('payslip')}>
              <Eye size={14} /> View Payslip (View-Only · Mobile Download Only)
            </button>
          </div>
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>Quick Links</h3>
          </div>
          <div className="quick-links-grid">
            {QUICK_LINKS.map((ql) => (
              <button
                key={ql.id}
                type="button"
                className="quick-link-tile"
                onClick={() => handleQuickAction(ql.action)}
              >
                <span className="ql-ico">{renderQuickIcon(ql.icon)}</span>
                <span>{ql.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Company Policies Card */}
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

      {/* QR Mobile Verification Modal */}
      {showMobileScanner && (
        <div className="modal-backdrop" onClick={() => setShowMobileScanner(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>
                <Smartphone size={18} /> Mobile App Verification &amp; Digital ID Scan
              </h3>
              <button type="button" className="icon-btn" onClick={() => setShowMobileScanner(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="mobile-scan-modal-body">
              <QrCodeGraphic size={150} />
              <div className="mobile-scan-details">
                <strong>Scan with Trusent Mobile App (iOS / Android)</strong>
                <p>
                  Employee: <b>{persona.name}</b> ({currentEmployeeId})<br />
                  Blood Group: <b>{persona.bloodGroup || EMPLOYEE_PROFILE.bloodGroup}</b> · Emergency:{' '}
                  <b>{persona.emergencyNumber || EMPLOYEE_PROFILE.emergencyNumber}</b>
                </p>
                <div className="mobile-scan-security-note">
                  <ShieldCheck size={15} />
                  <span>
                    Scanning links your verified mobile device, unlocking official PDF downloads in the Mobile App
                    (strictly disabled on web browsers).
                  </span>
                </div>
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn-outline" onClick={() => setShowMobileScanner(false)}>
                Close
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onVerifyMobileDevice?.();
                  setShowMobileScanner(false);
                }}
              >
                <CheckCircle2 size={15} /> Complete Mobile Verification Scan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
