import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Plus,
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
  QrCode,
  UserCheck,
} from 'lucide-react';
import { DigitalIdCard, MobileQrModal } from './DigitalIdCard';
import Greeting from './Greeting';
import LeaveBalanceRows from './LeaveBalanceRows';
import PunchInOutCard from './PunchInOutCard';
import { CompanyPoliciesCard, NoticeBoardCard } from '../../pages/policies/PolicyCenter';
import {
  COMPANY,
  EMPLOYEE_DOCUMENTS,
} from '../../data/mockHrmsData';
import {
  buildAttendanceMonth,
  formatMonthKey,
  getMonthLabel,
  getTodayYmd,
  LEAVE_TYPE_META,
  LEAVE_TYPE_ORDER,
  parseMonthKey,
  shiftMonthKey,
} from '../../utils/attendanceCalendar';

const MIN_CAL_MONTH = '2026-08';
const MAX_CAL_MONTH = '2027-12';

function AttendanceOverviewCompact({ stats, dayLabel, worked }) {
  const attendedDenom = stats.present + stats.late + stats.absent;
  const activePct = attendedDenom > 0 ? (((stats.present + stats.late) / attendedDenom) * 100).toFixed(1) : null;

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
          <strong>{stats.workingDays || 0}</strong>
          <span>Work Days</span>
        </div>
        <div className="att-day-worked" aria-live="polite">
          <span>{dayLabel}</span>
          <strong>{worked}</strong>
        </div>
        {activePct !== null && (
          <span className="pill-green" title="Attendance this month">
            {activePct}%
          </span>
        )}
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

export default function DashboardView({
  persona,
  personaKey = 'employee',
  activeCompany,
  currentEmployeeId = 'EMP1001',
  employees = [],
  punchState,
  punchLogs = [],
  attendanceDays = [],
  isPunching = false,
  onTogglePunch,
  onNavigate,
  leaveBalances = [],
  leaveRequests = [],
  regularizations = [],
  holidays = [],
  celebrations = [],
  onWish,
  announcements = [],
  policies = [],
  mobileVerified = false,
  onVerifyMobileDevice,
  onOpenPolicy,
  onOpenAddPolicy,
  onEditPolicy,
  onDeletePolicy,
  onOpenAckList,
  onQuickUploadPdf,
  onOpenModal,
}) {
  const company = activeCompany || COMPANY;
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [showMobileQrModal, setShowMobileQrModal] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const currentMonthKey = formatMonthKey(now.getFullYear(), now.getMonth());
  const [activeMonthKey, setActiveMonthKey] = useState(() => formatMonthKey(now.getFullYear(), now.getMonth()));
  const [selectedDay, setSelectedDay] = useState(() => now.getDate());

  const todayYmd = getTodayYmd(now);
  const currentEmp = employees.find((e) => e.id === currentEmployeeId);
  const cityScope = currentEmp?.city || persona.city || persona.workLocation || company.location || '';

  const quickMonthTabs = [
    shiftMonthKey(currentMonthKey, -2),
    shiftMonthKey(currentMonthKey, -1),
    currentMonthKey,
  ].map((key) => {
    const { year, monthIndex0 } = parseMonthKey(key);
    return { key, shortLabel: getMonthLabel(year, monthIndex0).short };
  });

  const calendarData = buildAttendanceMonth({
    monthKey: activeMonthKey,
    todayYmd,
    holidays,
    cityScope,
    leaveRequests,
    currentEmployeeId,
    personaName: persona.name,
    includeAllTeam: false,
    punchLogs,
    attendanceDays,
    punchState,
    regularizations,
  });

  const calendarMeta = calendarData.meta;
  const stats = calendarData.stats;
  const effectiveSelectedDay = Math.min(selectedDay, calendarMeta.daysCount);
  const selectedDayInfo = calendarData.days.find((d) => d.day === effectiveSelectedDay) || calendarData.days[0];

  const handleSelectMonth = (nextKey) => {
    if (nextKey < MIN_CAL_MONTH || nextKey > MAX_CAL_MONTH) return;
    setActiveMonthKey(nextKey);
    if (nextKey === currentMonthKey) {
      setSelectedDay(now.getDate());
    } else {
      const preview = buildAttendanceMonth({
        monthKey: nextKey,
        todayYmd,
        holidays,
        cityScope,
        leaveRequests,
        currentEmployeeId,
        personaName: persona.name,
        includeAllTeam: false,
        punchLogs,
        attendanceDays,
        punchState,
        regularizations,
      });
      const highlightDay = preview.days.find((d) => d.status.startsWith('leave-') || d.status === 'holiday');
      setSelectedDay(highlightDay?.day || 1);
    }
  };

  const firstName = persona.firstName || (persona.name || 'Ayush').split(' ')[0];

  return (
    <div className="dashboard-container">
      <div className="dash-fold-stage">
      {/* Crisp Original Header Row */}
      <div className="dash-header">
        <div>
          <Greeting name={firstName} />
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
                    onNavigate('payroll', 'payslip');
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
        <DigitalIdCard
          persona={persona}
          activeCompany={company}
          mobileVerified={mobileVerified}
          onNavigate={onNavigate}
          onOpenQrModal={() => setShowMobileQrModal(true)}
        />

        <PunchInOutCard
          punchState={punchState}
          punchLogs={punchLogs}
          isPunching={isPunching}
          onTogglePunch={onTogglePunch}
          onNavigate={onNavigate}
        />

        {/* 3. Attendance Overview (Live Leave Types & Company Holidays) & Embedded Calendar */}
        <div className="hrms-card att-overview-cal-card">
          <div className="card-head">
            <h3>Attendance Overview</h3>
            <div className="cal-pill-nav">
              <button
                type="button"
                className="cal-nav-btn"
                onClick={() => handleSelectMonth(shiftMonthKey(activeMonthKey, -1))}
                disabled={activeMonthKey <= MIN_CAL_MONTH}
                aria-label="Previous month"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="cal-pill-label">{calendarMeta.shortLabel}</span>
              <button
                type="button"
                className="cal-nav-btn"
                onClick={() => handleSelectMonth(shiftMonthKey(activeMonthKey, 1))}
                disabled={activeMonthKey >= MAX_CAL_MONTH}
                aria-label="Next month"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* 3-Month Quick Pill Strip */}
          <div className="att-3m-tabs">
            {quickMonthTabs.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`att-3m-pill ${activeMonthKey === m.key ? 'active' : ''}`}
                onClick={() => handleSelectMonth(m.key)}
              >
                {m.shortLabel}
              </button>
            ))}
          </div>

          <AttendanceOverviewCompact
            stats={stats}
            dayLabel={`${selectedDayInfo.day} ${calendarMeta.shortLabel.split(' ')[0]}`}
            worked={selectedDayInfo.worked}
          />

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
              {calendarData.days.map((cell) => {
                const isSelected = cell.day === effectiveSelectedDay;
                return (
                  <button
                    key={cell.day}
                    type="button"
                    className={`cal-tile ${cell.status} ${cell.isPendingLeave ? 'leave-pending' : ''} ${
                      cell.isToday ? 'is-today' : ''
                    } ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedDay(cell.day)}
                    title={`${cell.day} ${calendarMeta.label}: ${cell.note}`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="cal-mini-legend" aria-label="Leave & Holiday Calendar Legend">
              {LEAVE_TYPE_ORDER.map((id) => {
                const meta = LEAVE_TYPE_META[id];
                return (
                  <span key={id} className="cal-mini-leg-item" title={meta.label}>
                    <i style={{ background: meta.dotColor }} />
                    {meta.code}
                  </span>
                );
              })}
              <span className="cal-mini-leg-item" title="Company Holiday">
                <i style={{ background: '#7c3aed' }} />
                Hol
              </span>
            </div>

            {selectedDayInfo && (
              <div className="cal-selected-mini" title={selectedDayInfo.note}>
                <strong>
                  {selectedDayInfo.day} {calendarMeta.shortLabel.split(' ')[0]}
                </strong>
                <span>{selectedDayInfo.note}</span>
              </div>
            )}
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
          <div className="card-foot-center">
            <button type="button" className="card-link" onClick={() => onNavigate('celebrations')}>
              View All Celebrations
            </button>
          </div>
        </div>
      </section>

      {/* Row 2 (3-Column Row): Notice Board | Employee Documents (View Only) | Leave Tracker */}
      <section className="dash-row-3">
        <NoticeBoardCard
          announcements={announcements}
          policies={policies}
          personaKey={personaKey}
          onOpenPolicy={onOpenPolicy}
          onOpenAnnouncements={() => onOpenModal('announcements')}
          onOpenPostAnnouncement={() => onOpenModal('postAnnouncement')}
        />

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
            <button type="button" className="btn-soft-blue" onClick={() => onNavigate('payroll', 'payslip')}>
              <Eye size={14} /> View Payslip
            </button>
          </div>
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>Leave Tracker</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('leaves')}>
              View All
            </button>
          </div>
          <LeaveBalanceRows leaveBalances={leaveBalances} onApply={() => onOpenModal('applyLeave')} />
          <div className="card-foot-action">
            <button type="button" className="btn-soft-blue" onClick={() => onOpenModal('applyLeave')}>
              <CalendarPlus size={14} /> Apply for Leave
            </button>
          </div>
        </div>
      </section>
      </div>

      {/* Row 3: Company Policies (visible on scroll) */}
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

      <footer className="dash-footer">
        <span>{company.tagline}</span>
        <span className="footer-sep" />
        <a href="#policies" onClick={(e) => { e.preventDefault(); onNavigate('policies'); }}>
          {company.website}
        </a>
      </footer>

      <MobileQrModal
        open={showMobileQrModal}
        persona={persona}
        activeCompany={company}
        onClose={() => setShowMobileQrModal(false)}
        onVerifyMobileDevice={onVerifyMobileDevice}
      />
    </div>
  );
}
