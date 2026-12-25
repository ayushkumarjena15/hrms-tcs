import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Settings2,
  ShieldAlert,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { RocketWorkspaceArt } from '../../components/layout/BrandAssets';
import { ProxyAttendancePanel } from '../../components/attendance/ProxyAttendancePanel';
import AttendanceMonthLog from '../../components/attendance/AttendanceMonthLog';
import PunchPlace from '../../components/attendance/PunchPlace';
import WeeklyHoursCard from '../../components/attendance/WeeklyHoursCard';
import { isAdminRole, isApproverRole } from '../../data/demoAccounts';
import {
  COMPANY,
} from '../../data/mockHrmsData';
import { useNow } from '../../hooks/useNow';
import {
  buildAttendanceMonth,
  buildAttendanceWeek,
  formatMonthKey,
  getTodayYmd,
  LEAVE_TYPE_META,
  LEAVE_TYPE_ORDER,
  shiftMonthKey,
} from '../../utils/attendanceCalendar';

const MIN_CAL_MONTH = '2026-08';
const MAX_CAL_MONTH = '2027-12';

function formatShortIsoDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatCalStatusLabel(cell) {
  if (!cell) return '—';
  if (cell.leaveMeta) {
    const label = cell.primaryLeave?.displayType || cell.leaveMeta.label;
    return `${label} (${cell.primaryLeave?.status || 'Pending'})`;
  }
  if (cell.status === 'holiday') return cell.holiday?.type ? `${cell.holiday.type} Holiday` : 'Holiday';
  if (cell.status === 'weeklyOff') return 'Weekly Off';
  if (cell.status === 'noRecord') return 'No Record';
  if (cell.status === 'upcoming') return cell.isToday ? 'Not Punched In Yet' : 'Scheduled Working Day';
  return cell.status;
}

export default function AttendancePage({
  activeSub = '',
  personaKey = 'employee',
  currentEmployeeId = '',
  personaName = '',
  personaCity = '',
  activeCompany,
  employees = [],
  holidays = [],
  leaveRequests = [],
  punchState,
  punchLogs = [],
  attendanceDays = [],
  teamPunches = [],
  isPunching = false,
  onTogglePunch,
  onProxyPunch,
  attendanceConfig = {
    regularizationEnabled: true,
    allowSingle: true,
    allowMultiple: true,
    allowInterval: true,
    maxWindowHours: 48,
  },
  onSaveAttendanceConfig,
  onSendAttendanceCommand,
  regularizations = [],
  onSubmitRegularization,
  onUpdateRegularizationStatus,
  onDeleteRegularization,
}) {
  const company = activeCompany || COMPANY;
  const isAdmin = isAdminRole(personaKey);
  const isApprover = isApproverRole(personaKey) && Boolean(onUpdateRegularizationStatus);
  const canTakeProxyAttendance = (personaKey === 'manager' || personaKey === 'hr_admin') && Boolean(onProxyPunch);

  const hasPunchedInToday = punchState?.hasPunchedInToday ?? Boolean(punchState?.checkInTime);
  const hasPunchedOutToday = punchState?.hasPunchedOutToday ?? Boolean(punchState?.checkOutTime);
  const canPunchOut = punchState?.canPunchOut ?? (hasPunchedInToday && !hasPunchedOutToday);
  const dailyLimitReached = punchState?.dailyLimitReached ?? (hasPunchedInToday && hasPunchedOutToday);

  const [tab, setTab] = useState(activeSub === 'view-all' ? 'view-all' : 'overview');
  const now = useNow();
  const currentMonthKey = formatMonthKey(now.getFullYear(), now.getMonth());
  const todayYmd = getTodayYmd(now);
  const [calMonthKey, setCalMonthKey] = useState(() => formatMonthKey(new Date().getFullYear(), new Date().getMonth()));
  const [selectedCalDayNum, setSelectedCalDayNum] = useState(() => new Date().getDate());
  const [calendarScope, setCalendarScope] = useState(() => (isApprover ? 'team' : 'personal'));

  useEffect(() => {
    setCalendarScope(isApprover ? 'team' : 'personal');
  }, [isApprover]);

  const calendarOptions = {
    todayYmd,
    holidays,
    cityScope: personaCity || company.location || '',
    leaveRequests,
    currentEmployeeId,
    personaName,
    punchLogs,
    attendanceDays,
    punchState,
    regularizations,
    nowMinutes: now.getHours() * 60 + now.getMinutes(),
  };
  const includeAllTeam = isApprover && calendarScope === 'team';
  const fullCalendar = buildAttendanceMonth({ ...calendarOptions, monthKey: calMonthKey, includeAllTeam });

  // The person's own attendance, also when the calendar above shows the team's leave.
  const myMonth = includeAllTeam ? buildAttendanceMonth({ ...calendarOptions, monthKey: calMonthKey }) : fullCalendar;
  const myWeek = buildAttendanceWeek(calendarOptions);
  const myToday = myWeek.find((d) => d.isToday);
  const [logMonthKey, setLogMonthKey] = useState(currentMonthKey);
  const logMonth = buildAttendanceMonth({ ...calendarOptions, monthKey: logMonthKey });
  const logDays = logMonth.days.filter((d) => !d.isFuture).reverse();

  const selectedCalDay =
    fullCalendar.days.find((d) => d.day === Math.min(selectedCalDayNum, fullCalendar.meta.daysCount)) ||
    fullCalendar.days[0];

  const handleCalMonthChange = (nextKey) => {
    if (nextKey < MIN_CAL_MONTH || nextKey > MAX_CAL_MONTH) return;
    setCalMonthKey(nextKey);
    if (nextKey === currentMonthKey) {
      setSelectedCalDayNum(now.getDate());
    } else {
      const preview = buildAttendanceMonth({ ...calendarOptions, monthKey: nextKey, includeAllTeam });
      const highlight = preview.days.find((d) => d.status.startsWith('leave-') || d.status === 'holiday');
      setSelectedCalDayNum(highlight?.day || 1);
    }
  };

  // Regularization form state
  const [regMode, setRegMode] = useState('single');
  const [singleDate, setSingleDate] = useState(todayYmd);
  const [multiDateInput, setMultiDateInput] = useState(todayYmd);
  const [multiDates, setMultiDates] = useState([]);
  const [intervalFrom, setIntervalFrom] = useState(todayYmd);
  const [intervalTo, setIntervalTo] = useState(todayYmd);
  const [session, setSession] = useState('Full Day (10:00 AM - 06:00 PM)');
  const [reason, setReason] = useState('');
  const [commandInput, setCommandInput] = useState('');

  useEffect(() => {
    if (activeSub === 'view-all') setTab('view-all');
  }, [activeSub]);

  const handleAddMultiDate = () => {
    if (multiDateInput && !multiDates.includes(multiDateInput)) {
      setMultiDates((prev) => [...prev, multiDateInput].sort());
    }
  };

  const handleRegSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim() || !onSubmitRegularization) return;
    let payload;
    if (regMode === 'single') {
      payload = {
        mode: 'single',
        modeLabel: 'Single',
        dates: [singleDate],
        summary: formatShortIsoDate(singleDate),
        session,
        reason: reason.trim(),
      };
    } else if (regMode === 'multiple') {
      if (multiDates.length === 0) return;
      payload = {
        mode: 'multiple',
        modeLabel: `Multiple (${multiDates.length}d)`,
        dates: multiDates,
        summary: multiDates.map(formatShortIsoDate).join(', '),
        session,
        reason: reason.trim(),
      };
    } else {
      payload = {
        mode: 'interval',
        modeLabel: 'Date Interval',
        dates: [intervalFrom, intervalTo],
        summary: `${formatShortIsoDate(intervalFrom)} – ${formatShortIsoDate(intervalTo)}`,
        session,
        reason: reason.trim(),
      };
    }
    onSubmitRegularization(payload);
    setReason('');
  };

  const handleCommandSubmit = (e) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    onSendAttendanceCommand?.(commandInput.trim());
    setCommandInput('');
  };

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Attendance, Regularization &amp; Multi-City Logs</h2>
          <p>{company.shift} · {company.officeAddress}</p>
        </div>
        <div className="tab-pills">
          <button
            type="button"
            className={tab === 'overview' ? 'active' : ''}
            onClick={() => setTab('overview')}
          >
            <CalendarCheck2 size={14} /> Overview &amp; Regularize
          </button>
          <button
            type="button"
            className={tab === 'view-all' ? 'active' : ''}
            onClick={() => setTab('view-all')}
          >
            <CalendarDays size={14} /> View All &amp; Full Calendar
          </button>
        </div>
      </div>

      {tab === 'overview' ? (
        <>
          {/* Restored Dark Navy Check-In Hero Card */}
          <div className="hrms-card checkin-hero-card">
            <div className="checkin-hero-left">
              <div className="hero-date-row">
                <strong>Active Attendance Shift</strong>
                <span className="pill-blue-soft">{company.shift}</span>
                <span className={attendanceConfig.regularizationEnabled ? 'pill-green' : 'pill-red'}>
                  {attendanceConfig.regularizationEnabled
                    ? `Regularization ON (${attendanceConfig.maxWindowHours || 48}h)`
                    : 'Regularization Disabled'}
                </span>
              </div>
              <div className="hero-stats-row">
                <div>
                  <span>First Check In</span>
                  <strong>{punchState.checkInTime || '—'}</strong>
                </div>
                <div>
                  <span>Last Check Out</span>
                  <strong>{punchState.checkOutTime || punchState.lastPunchOut || '—'}</strong>
                </div>
                <div>
                  <span>Total Working Hours</span>
                  <strong>{myToday.hours}</strong>
                </div>
              </div>
              <div className="dark-pill-bar">
                <button
                  type="button"
                  className={`white-pill-btn ${canPunchOut ? 'danger-text' : ''}`}
                  onClick={() => onTogglePunch(canPunchOut ? 'Check-Out' : 'Check-In')}
                  disabled={dailyLimitReached || isPunching}
                  title={dailyLimitReached ? 'Daily limit reached: 1 Punch In & 1 Punch Out per day' : undefined}
                >
                  {isPunching ? 'Finding your location…' : dailyLimitReached ? 'Daily Punch Complete' : canPunchOut ? 'Check Out' : 'Check In'} <ArrowRight size={15} />
                </button>
                <span className="pill-bar-status">
                  <MapPin size={14} />{' '}
                  {dailyLimitReached
                    ? 'Completed Today (1 In / 1 Out)'
                    : punchState.isCheckedIn
                    ? 'Checked In (Active)'
                    : 'Not Punched In Today'}
                </span>
              </div>
            </div>
            <div className="checkin-hero-art">
              <RocketWorkspaceArt />
            </div>
          </div>

          {/* Admin Configurable Regularization Policy Engine */}
          {isAdmin && (
            <div className="hrms-card">
              <div className="card-head">
                <h3>
                  <Settings2 size={16} className="txt-blue" /> Attendance Regularization Configurator (Admin)
                </h3>
                <button
                  type="button"
                  className={attendanceConfig.regularizationEnabled ? 'btn-primary btn-xs-pad' : 'btn-outline btn-xs-pad'}
                  onClick={() =>
                    onSaveAttendanceConfig?.({
                      ...attendanceConfig,
                      regularizationEnabled: !attendanceConfig.regularizationEnabled,
                      policyNote: !attendanceConfig.regularizationEnabled
                        ? 'Attendance regularization enabled by HR Admin.'
                        : 'Attendance regularization DISABLED (company does not follow regularization).',
                    })
                  }
                >
                  {attendanceConfig.regularizationEnabled ? 'Enabled (Click to Disable)' : 'Disabled (Click to Enable)'}
                </button>
              </div>

              <div className="reg-config-grid">
                <label className="reg-toggle-chip">
                  <input
                    type="checkbox"
                    checked={Boolean(attendanceConfig.allowSingle)}
                    onChange={(e) => onSaveAttendanceConfig?.({ ...attendanceConfig, allowSingle: e.target.checked })}
                  />
                  <span>Single Date</span>
                </label>
                <label className="reg-toggle-chip">
                  <input
                    type="checkbox"
                    checked={Boolean(attendanceConfig.allowMultiple)}
                    onChange={(e) => onSaveAttendanceConfig?.({ ...attendanceConfig, allowMultiple: e.target.checked })}
                  />
                  <span>Multiple Dates</span>
                </label>
                <label className="reg-toggle-chip">
                  <input
                    type="checkbox"
                    checked={Boolean(attendanceConfig.allowInterval)}
                    onChange={(e) => onSaveAttendanceConfig?.({ ...attendanceConfig, allowInterval: e.target.checked })}
                  />
                  <span>Date Interval</span>
                </label>
                <label className="reg-window-select">
                  <span>Window:</span>
                  <select
                    value={attendanceConfig.maxWindowHours || 48}
                    onChange={(e) =>
                      onSaveAttendanceConfig?.({ ...attendanceConfig, maxWindowHours: Number(e.target.value) })
                    }
                  >
                    <option value={24}>24 Hours</option>
                    <option value={48}>48 Hours</option>
                    <option value={72}>72 Hours</option>
                    <option value={168}>7 Days</option>
                  </select>
                </label>
              </div>

              <form className="command-bar-form" onSubmit={handleCommandSubmit}>
                <Terminal size={16} className="txt-blue" />
                <input
                  type="text"
                  placeholder='Enter policy command (e.g. "disable regularization", "enable regularization", "set 72h")'
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                />
                <button type="submit" className="btn-primary btn-xs-pad">Apply Command</button>
              </form>
            </div>
          )}

          {/* Crisp Weekly Work Hours Bar Chart + Punch Trail */}
          <div className="two-col-grid">
            <WeeklyHoursCard days={myWeek} />

            <div className="hrms-card">
              <div className="card-head">
                <h3>Recent Punch Trail</h3>
                <Clock size={16} className="muted" />
              </div>
              <div className="punch-trail-list">
                {punchLogs.length === 0 ? (
                  <div className="admin-empty-box">No punches recorded today yet (1 Punch In &amp; 1 Punch Out allowed per day).</div>
                ) : (
                  punchLogs.map((log, i) => (
                    <div key={log.id || i} className="punch-trail-row">
                      <span className={log.action === 'Check-In' ? 'pill-green' : 'pill-amber'}>
                        {log.action}
                      </span>
                      {log.isProxy && (
                        <span className="pill-purple" title={log.proxyNote || 'Proxy attendance'}>
                          Proxy{log.proxyByName ? ` · ${log.proxyByName}` : ''}
                        </span>
                      )}
                      <strong>{log.time}</strong>
                      <PunchPlace log={log} />
                      {log.punchDate && <span className="muted-xs">{log.punchDate}</span>}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {canTakeProxyAttendance && (
            <ProxyAttendancePanel
              personaKey={personaKey}
              currentEmployeeId={currentEmployeeId}
              employees={employees}
              onSubmit={onProxyPunch}
            />
          )}

          {isApproverRole(personaKey) && (
            <div className="hrms-card">
              <div className="card-head">
                <h3>
                  <MapPin size={16} className="txt-blue" /> Today&apos;s Punch Locations ({teamPunches.length})
                </h3>
                <span className="muted-xs">Location is taken only when a person punches · Place names: GeoNames</span>
              </div>
              {teamPunches.length === 0 ? (
                <div className="admin-empty-box">Nobody has punched yet today.</div>
              ) : (
                <div className="table-scroll-wrap">
                  <table className="hrms-table">
                    <thead>
                      <tr><th>Employee</th><th>Punch</th><th>Time</th><th>Where</th><th>Source</th></tr>
                    </thead>
                    <tbody>
                      {teamPunches.map((log) => (
                        <tr key={log.id}>
                          <td><strong>{log.employeeName}</strong> <span className="muted-xs">{log.employeeId}</span></td>
                          <td><span className={log.action === 'Check-In' ? 'pill-green' : 'pill-amber'}>{log.action}</span></td>
                          <td>{log.time}</td>
                          <td><PunchPlace log={log} /></td>
                          <td>
                            {log.isProxy ? (
                              <span className="pill-purple" title={log.proxyNote || 'Proxy attendance'}>
                                Proxy{log.proxyByName ? ` by ${log.proxyByName}` : ''}
                              </span>
                            ) : (
                              <span className="muted-xs">Self Punch</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Restored Two-Col Regularization Split Grid (Logs + Single/Multiple/Interval Form) */}
          <div className="two-col-grid reg-split-grid">
            <div className="hrms-card">
              <div className="card-head reg-card-head">
                <div>
                  <h3>{logMonth.meta.label} Attendance Logs</h3>
                  <p className="muted-sm">Press Pick on a day to add it to the request</p>
                </div>
                <div className="cal-pill-nav">
                  <button
                    type="button"
                    className="cal-nav-btn"
                    onClick={() => setLogMonthKey(shiftMonthKey(logMonthKey, -1))}
                    disabled={logMonthKey <= MIN_CAL_MONTH}
                    aria-label="Previous month of logs"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="cal-pill-label">{logMonth.meta.shortLabel}</span>
                  <button
                    type="button"
                    className="cal-nav-btn"
                    onClick={() => setLogMonthKey(shiftMonthKey(logMonthKey, 1))}
                    disabled={logMonthKey >= currentMonthKey}
                    aria-label="Next month of logs"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
                <div className="tab-pills reg-mode-pills">
                  {attendanceConfig.allowSingle && (
                    <button
                      type="button"
                      className={regMode === 'single' ? 'active' : ''}
                      onClick={() => setRegMode('single')}
                    >
                      Single
                    </button>
                  )}
                  {attendanceConfig.allowMultiple && (
                    <button
                      type="button"
                      className={regMode === 'multiple' ? 'active' : ''}
                      onClick={() => setRegMode('multiple')}
                    >
                      Multiple
                    </button>
                  )}
                  {attendanceConfig.allowInterval && (
                    <button
                      type="button"
                      className={regMode === 'interval' ? 'active' : ''}
                      onClick={() => setRegMode('interval')}
                    >
                      Date Interval
                    </button>
                  )}
                </div>
              </div>

              <div className="reg-table-wrap att-log-scroll">
                <table className="hrms-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Hours</th>
                      <th>Status</th>
                      <th>Regularize</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logDays.map((d) => {
                      const iso = d.ymd;
                      const requested = d.regularization && d.regularization.status !== 'Rejected' ? d.regularization : null;
                      const selected =
                        (regMode === 'single' && singleDate === iso) ||
                        (regMode === 'multiple' && multiDates.includes(iso)) ||
                        (regMode === 'interval' && iso >= intervalFrom && iso <= intervalTo);
                      return (
                        <tr key={iso} className={selected ? 'reg-row-selected' : ''} title={d.note}>
                          <td><strong>{d.day} {logMonth.meta.shortLabel.split(' ')[0]}</strong></td>
                          <td>{d.inTime}</td>
                          <td>{d.outTime}</td>
                          <td>{d.hours}</td>
                          <td>
                            <span className={`status-badge ${d.leaveMeta ? 'holiday' : d.status}`}>{formatCalStatusLabel(d)}</span>
                          </td>
                          <td className="reg-action-cell">
                            {requested ? (
                              <span className={`${requested.status === 'Approved' ? 'pill-green' : 'pill-amber'} reg-pending-pill`}>{requested.status}</span>
                            ) : (
                              <button
                                type="button"
                                className="btn-xs-outline"
                                disabled={!attendanceConfig.regularizationEnabled}
                                onClick={() => {
                                  if (regMode === 'single') setSingleDate(iso);
                                  else if (regMode === 'multiple') {
                                    setMultiDates((p) => (p.includes(iso) ? p.filter((d) => d !== iso) : [...p, iso].sort()));
                                  } else {
                                    // The first pick starts the interval, a later day ends it.
                                    if (intervalFrom === intervalTo && iso > intervalFrom) setIntervalTo(iso);
                                    else {
                                      setIntervalFrom(iso);
                                      setIntervalTo(iso);
                                    }
                                  }
                                }}
                              >
                                {selected ? 'Selected' : 'Pick'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="hrms-card reg-form-card">
              <div className="card-head">
                <h3>Regularization Request</h3>
                <span className="pill-blue-soft">{regMode.toUpperCase()}</span>
              </div>

              {!attendanceConfig.regularizationEnabled ? (
                <div className="reg-disabled-banner">
                  <ShieldAlert size={18} />
                  <div>
                    <strong>Attendance Regularization Disabled</strong>
                    <p>{attendanceConfig.policyNote || 'Disabled per company configuration.'}</p>
                  </div>
                </div>
              ) : (
                <form className="modal-form" onSubmit={handleRegSubmit}>
                  {regMode === 'single' && (
                    <label>
                      Selected Date
                      <input type="date" max={todayYmd} value={singleDate} onChange={(e) => setSingleDate(e.target.value)} required />
                    </label>
                  )}

                  {regMode === 'multiple' && (
                    <div>
                      <label>
                        Add Dates
                        <div className="reg-multi-picker-row">
                          <input type="date" max={todayYmd} value={multiDateInput} onChange={(e) => setMultiDateInput(e.target.value)} />
                          <button type="button" className="btn-outline" onClick={handleAddMultiDate}>
                            + Add
                          </button>
                        </div>
                      </label>
                      <div className="reg-date-chips">
                        {multiDates.map((d) => (
                          <span key={d} className="reg-date-chip">
                            {formatShortIsoDate(d)}
                            <button
                              type="button"
                              onClick={() => setMultiDates((p) => p.filter((x) => x !== d))}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {regMode === 'interval' && (
                    <div className="form-grid-2">
                      <label>
                        From Date
                        <input type="date" max={todayYmd} value={intervalFrom} onChange={(e) => setIntervalFrom(e.target.value)} required />
                      </label>
                      <label>
                        To Date
                        <input type="date" max={todayYmd} value={intervalTo} min={intervalFrom} onChange={(e) => setIntervalTo(e.target.value)} required />
                      </label>
                    </div>
                  )}

                  <label>
                    Regularization Session
                    <select value={session} onChange={(e) => setSession(e.target.value)}>
                      <option>Full Day (10:00 AM - 06:00 PM)</option>
                      <option>Missed Check-In Correction</option>
                      <option>Missed Check-Out Correction</option>
                      <option>Client Site / On Duty</option>
                    </select>
                  </label>

                  <label>
                    Reason / Missed Punch Note
                    <textarea
                      rows={3}
                      placeholder="e.g., Client visit or biometric sync issue..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      required
                    />
                  </label>

                  <button type="submit" className="btn-primary" disabled={regMode === 'multiple' && multiDates.length === 0}>
                    Submit Regularization
                  </button>
                </form>
              )}

              {regularizations.length > 0 && (
                <div className="reg-history-section">
                  <div className="reg-history-head">
                    <strong>Submitted Requests ({regularizations.length})</strong>
                  </div>
                  <div className="reg-history-list">
                    {regularizations.map((r) => (
                      <div key={r.id} className="reg-history-item">
                        <div className="reg-history-top">
                          <span className="pill-blue-soft">{r.modeLabel}</span>
                          <span className={r.status === 'Approved' ? 'pill-green' : r.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                            {r.status}
                          </span>
                        </div>
                        <div className="reg-history-dates">{r.summary}</div>
                        <div className="reg-history-meta">{r.session} · {r.reason}</div>
                        <div className="action-btn-group" style={{ marginTop: 6 }}>
                          {isApprover && r.status === 'Pending' && (
                            <>
                              <button type="button" className="btn-xs btn-approve" onClick={() => onUpdateRegularizationStatus?.(r.id, 'Approved')}>
                                <CheckCircle2 size={12} /> Accept
                              </button>
                              <button type="button" className="btn-xs btn-reject" onClick={() => onUpdateRegularizationStatus?.(r.id, 'Rejected')}>
                                <XCircle size={12} /> Reject
                              </button>
                            </>
                          )}
                          <button type="button" className="btn-xs reg-withdraw-btn" onClick={() => onDeleteRegularization?.(r.id)}>
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        /* VIEW ALL & FULL CALENDAR TAB */
        <div className="role-stack">
          <div className="hrms-card">
            <div className="card-head">
              <h3>
                <CalendarDays size={16} className="txt-blue" /> Full Monthly Calendar — {fullCalendar.meta.label}
              </h3>
              <div className="full-cal-toolbar-controls">
                {isApprover && (
                  <div className="tab-pills" aria-label="Calendar Leave Scope">
                    <button
                      type="button"
                      className={calendarScope === 'team' ? 'active' : ''}
                      onClick={() => setCalendarScope('team')}
                    >
                      Team Leaves
                    </button>
                    <button
                      type="button"
                      className={calendarScope === 'personal' ? 'active' : ''}
                      onClick={() => setCalendarScope('personal')}
                    >
                      My Calendar
                    </button>
                  </div>
                )}
                <div className="cal-pill-nav">
                  <button
                    type="button"
                    className="cal-nav-btn"
                    onClick={() => handleCalMonthChange(shiftMonthKey(calMonthKey, -1))}
                    disabled={calMonthKey <= MIN_CAL_MONTH}
                    aria-label="Previous month"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="cal-pill-label">{fullCalendar.meta.shortLabel}</span>
                  <button
                    type="button"
                    className="cal-nav-btn"
                    onClick={() => handleCalMonthChange(shiftMonthKey(calMonthKey, 1))}
                    disabled={calMonthKey >= MAX_CAL_MONTH}
                    aria-label="Next month"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
                {calMonthKey !== currentMonthKey && (
                  <button
                    type="button"
                    className="btn-xs-outline"
                    onClick={() => handleCalMonthChange(currentMonthKey)}
                  >
                    Today
                  </button>
                )}
              </div>
            </div>

            <div className="cal-legend-inline" style={{ marginBottom: 12 }}>
              <span className="legend-dot-pill fixed">Present ({fullCalendar.stats.present})</span>
              <span className="legend-dot-pill optional">Late ({fullCalendar.stats.late})</span>
              <span className="legend-dot-pill red">Absent ({fullCalendar.stats.absent})</span>
              <span className="legend-dot-pill purple">Holiday ({fullCalendar.stats.holiday})</span>
              <span className="legend-dot-pill slate">W. Off ({fullCalendar.stats.weeklyOff})</span>
              {LEAVE_TYPE_ORDER.map((id) => {
                const meta = LEAVE_TYPE_META[id];
                const cnt = fullCalendar.stats.leaveByType[meta.code] || 0;
                return (
                  <span key={id} className={`legend-dot-pill ${meta.className}`}>
                    {meta.label} ({meta.code}{cnt > 0 ? ` · ${cnt}d` : ''})
                  </span>
                );
              })}
              <span className="legend-dot-pill pending-dashed">Pending Leave</span>
            </div>

            <div className="full-cal-split">
              <div className="full-cal-grid-wrap">
                <div className="cal-grid cal-weekdays">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
                <div className="cal-grid cal-heatmap-days">
                  {fullCalendar.meta.prevDays.map((d) => (
                    <span key={`p-${d}`} className="cal-tile muted">{d}</span>
                  ))}
                  {fullCalendar.days.map((cell) => {
                    const subTag = cell.leaveMeta
                      ? `${cell.leaveMeta.code}${cell.leaves.length > 1 ? `+${cell.leaves.length - 1}` : ''}`
                      : cell.status === 'holiday'
                      ? 'HOL'
                      : cell.isToday
                      ? 'TODAY'
                      : '';
                    return (
                      <button
                        key={cell.day}
                        type="button"
                        className={`cal-tile ${cell.status} ${cell.isPendingLeave ? 'leave-pending' : ''} ${
                          cell.isToday ? 'is-today' : ''
                        } ${selectedCalDay?.day === cell.day ? 'selected' : ''}`}
                        onClick={() => setSelectedCalDayNum(cell.day)}
                        title={`${cell.day} ${fullCalendar.meta.label}: ${cell.note}`}
                      >
                        <span>{cell.day}</span>
                        {subTag && <small className="cal-tile-sub">{subTag}</small>}
                      </button>
                    );
                  })}
                </div>
              </div>
              {selectedCalDay && (
                <div className="full-cal-inspector">
                  <div className="cal-inspector-head">
                    <span className="pill-blue-soft">
                      {selectedCalDay.day} {fullCalendar.meta.label}
                    </span>
                    {selectedCalDay.isToday && <span className="pill-green">Today</span>}
                  </div>
                  <h4 style={{ margin: '8px 0' }}>{selectedCalDay.note}</h4>

                  {selectedCalDay.holiday && (
                    <div className="cal-inspector-hol-card">
                      <strong>{selectedCalDay.holiday.name}</strong>
                      <span>
                        {selectedCalDay.holiday.type} Holiday · {selectedCalDay.holiday.city || 'All Cities'}
                      </span>
                      {selectedCalDay.holiday.govtClause && (
                        <small>{selectedCalDay.holiday.govtClause}</small>
                      )}
                    </div>
                  )}

                  {selectedCalDay.professionalList?.length > 0 && (
                    <div className="cal-inspector-hol-card professional">
                      <strong>Office Observance (Open Working Day)</strong>
                      <span>{selectedCalDay.professionalList.map((p) => p.name).join(', ')}</span>
                    </div>
                  )}

                  {selectedCalDay.leaves?.length > 0 && (
                    <div className="cal-inspector-leaves">
                      {selectedCalDay.leaves.map((lv) => (
                        <div key={lv.id} className="cal-inspector-leave-card">
                          <div className="cal-inspector-leave-top">
                            <span className={`pill-leave ${lv.meta.pillClass}`}>
                              {lv.displayType} ({lv.meta.code})
                            </span>
                            <span className={lv.isApproved ? 'pill-green' : 'pill-amber'}>
                              {lv.status}
                            </span>
                          </div>
                          <div className="cal-inspector-leave-meta">
                            <strong>{lv.employee}</strong> · {lv.from} &rarr; {lv.to} ({lv.days}d)
                          </div>
                          {lv.reason && <div className="muted-xs">{lv.reason}</div>}
                          {lv.approverChain && (
                            <div className="muted-xs">Approvers: {lv.approverChain}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="kv-grid">
                    <div>
                      <span>Status</span>
                      <strong style={{ textTransform: 'capitalize' }}>
                        {formatCalStatusLabel(selectedCalDay)}
                      </strong>
                    </div>
                    <div><span>Check-In</span><strong>{selectedCalDay.inTime}</strong></div>
                    <div><span>Check-Out</span><strong>{selectedCalDay.outTime}</strong></div>
                    <div><span>Duration</span><strong>{selectedCalDay.hours}</strong></div>
                  </div>

                  {selectedCalDay.regularization && (
                    <div className="cal-inspector-reg-note">
                      Regularization ({selectedCalDay.regularization.id}): <b>{selectedCalDay.regularization.status}</b>
                    </div>
                  )}

                  {attendanceConfig.regularizationEnabled &&
                    (selectedCalDay.status === 'absent' || selectedCalDay.status === 'late') &&
                    !selectedCalDay.regularization && (
                      <button
                        type="button"
                        className="btn-soft-blue"
                        style={{ marginTop: 12, width: '100%' }}
                        onClick={() => {
                          setRegMode('single');
                          setSingleDate(selectedCalDay.ymd);
                          setLogMonthKey(calMonthKey);
                          setTab('overview');
                        }}
                      >
                        Regularize {selectedCalDay.day} {fullCalendar.meta.shortLabel}
                      </button>
                    )}
                </div>
              )}
            </div>
          </div>

          <AttendanceMonthLog calendar={myMonth} statusLabel={formatCalStatusLabel} />
        </div>
      )}
    </div>
  );
}
