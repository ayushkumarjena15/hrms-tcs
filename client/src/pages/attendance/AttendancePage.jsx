import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Clock,
  MapPin,
  Settings2,
  ShieldAlert,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { RocketWorkspaceArt } from '../../components/layout/BrandAssets';
import { isAdminRole, isApproverRole } from '../../data/demoAccounts';
import {
  ATTENDANCE_CALENDAR_OCT,
  ATTENDANCE_LOG_ROWS,
  COMPANY,
  OCTOBER_2026_DAYS,
  WEEKLY_ATTENDANCE_BARS,
} from '../../data/mockHrmsData';

const ALL_CITIES = ['Gurugram', 'Bengaluru', 'Mumbai'];

function toOctIsoDate(day) {
  return `2026-10-${String(day).padStart(2, '0')}`;
}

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

function dayTileClass(status) {
  if (status === 'present') return 'present';
  if (status === 'late') return 'late';
  if (status === 'absent') return 'absent';
  if (status === 'leave') return 'leave';
  if (status === 'holiday') return 'holiday';
  return 'weeklyOff';
}

export default function AttendancePage({
  activeSub = '',
  personaKey = 'employee',
  punchState,
  punchLogs = [],
  onTogglePunch,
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
  const isAdmin = isAdminRole(personaKey);
  const isApprover = isApproverRole(personaKey);

  const [tab, setTab] = useState(activeSub === 'view-all' ? 'view-all' : 'overview');
  const [statusFilter, setStatusFilter] = useState('All');

  // View All & Multi-City / Multiple Check-In State
  const [cityMode, setCityMode] = useState('multiple');
  const [oneCity, setOneCity] = useState('Gurugram');
  const [selectedCities, setSelectedCities] = useState(['Gurugram', 'Bengaluru', 'Mumbai']);
  const [selectedRowIds, setSelectedRowIds] = useState([]);
  const [checkedPunches, setCheckedPunches] = useState(() => {
    const map = {};
    ATTENDANCE_LOG_ROWS.forEach((r) => {
      (r.multipleCheckIns || []).forEach((mc) => {
        map[mc.id] = Boolean(mc.verified);
      });
    });
    return map;
  });
  const [selectedCalDay, setSelectedCalDay] = useState(ATTENDANCE_CALENDAR_OCT[27]);

  // Regularization form state
  const [regMode, setRegMode] = useState('single');
  const [singleDate, setSingleDate] = useState('2026-10-26');
  const [multiDateInput, setMultiDateInput] = useState('2026-10-21');
  const [multiDates, setMultiDates] = useState(['2026-10-21', '2026-10-26']);
  const [intervalFrom, setIntervalFrom] = useState('2026-10-26');
  const [intervalTo, setIntervalTo] = useState('2026-10-28');
  const [session, setSession] = useState('Full Day (10:00 AM - 06:00 PM)');
  const [reason, setReason] = useState('');
  const [commandInput, setCommandInput] = useState('');

  useEffect(() => {
    if (activeSub === 'view-all') setTab('view-all');
  }, [activeSub]);

  const toggleMultiCity = (city) => {
    setSelectedCities((prev) =>
      prev.includes(city) ? (prev.length > 1 ? prev.filter((c) => c !== city) : prev) : [...prev, city]
    );
  };

  const filteredLogs = ATTENDANCE_LOG_ROWS.filter((row) => {
    const matchStatus = statusFilter === 'All' || row.status === statusFilter;
    const matchCity =
      row.city === 'All Cities' ||
      (cityMode === 'one' ? row.city === oneCity : selectedCities.includes(row.city));
    return matchStatus && matchCity;
  });

  const allVisibleSelected =
    filteredLogs.length > 0 && filteredLogs.every((row) => selectedRowIds.includes(row.id));

  const toggleSelectAllTab = () => {
    if (allVisibleSelected) setSelectedRowIds([]);
    else setSelectedRowIds(filteredLogs.map((r) => r.id));
  };

  const toggleRowSelect = (id) => {
    setSelectedRowIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleCheckInBox = (mcId) => {
    setCheckedPunches((prev) => ({ ...prev, [mcId]: !prev[mcId] }));
  };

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

  const pendingByDate = {};
  regularizations.forEach((item) => {
    (item.dates || []).forEach((d) => {
      pendingByDate[d] = item;
    });
  });

  const octEntries = Object.entries(OCTOBER_2026_DAYS).slice(0, 14);

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Attendance, Regularization &amp; Multi-City Logs</h2>
          <p>{COMPANY.shift} · {COMPANY.officeAddress}</p>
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
                <span className="pill-blue-soft">{COMPANY.shift}</span>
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
                  <strong>{punchState.totalHours || '06h 14m'}</strong>
                </div>
              </div>
              <div className="dark-pill-bar">
                <button
                  type="button"
                  className={`white-pill-btn ${punchState.isCheckedIn ? 'danger-text' : ''}`}
                  onClick={() => onTogglePunch('Gurugram Office')}
                >
                  {punchState.isCheckedIn ? 'Check Out' : 'Check In'} <ArrowRight size={15} />
                </button>
                <span className="pill-bar-status">
                  <MapPin size={14} /> Gurugram Office · {punchState.isCheckedIn ? 'Checked In (Active)' : 'Checked Out'}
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
                        ? 'Attendance regularization enabled by Company Admin.'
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
            <div className="hrms-card">
              <div className="card-head">
                <h3>Weekly Work Hours</h3>
                <span className="pill-blue-soft">Target: 9h / day</span>
              </div>
              <div className="bar-chart-wrap">
                {WEEKLY_ATTENDANCE_BARS.map((bar) => (
                  <div key={bar.day} className="bar-col">
                    <div className="bar-val">{bar.hours}h</div>
                    <div className="bar-track">
                      <div
                        className={`bar-fill ${bar.status === 'Late' ? 'bar-amber' : 'bar-green'}`}
                        style={{ height: `${Math.min(100, (bar.hours / 10) * 100)}%` }}
                      />
                    </div>
                    <div className="bar-lbl">{bar.day}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="hrms-card">
              <div className="card-head">
                <h3>Today&apos;s Punch Trail</h3>
                <Clock size={16} className="muted" />
              </div>
              <div className="punch-trail-list">
                {punchLogs.map((log, i) => (
                  <div key={log.id || i} className="punch-trail-row">
                    <span className={log.action === 'Check-In' ? 'pill-green' : 'pill-amber'}>
                      {log.action}
                    </span>
                    <strong>{log.time}</strong>
                    <span className="muted-sm">
                      <MapPin size={12} style={{ verticalAlign: '-2px' }} /> {log.location}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Restored Two-Col Regularization Split Grid (Logs + Single/Multiple/Interval Form) */}
          <div className="two-col-grid reg-split-grid">
            <div className="hrms-card">
              <div className="card-head reg-card-head">
                <div>
                  <h3>October 2026 Attendance Logs</h3>
                  <p className="muted-sm">Click any row below to pick dates behind Status</p>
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

              <div className="reg-table-wrap">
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
                    {octEntries.map(([day, info]) => {
                      const iso = toOctIsoDate(day);
                      const pending = pendingByDate[iso];
                      const selected =
                        (regMode === 'single' && singleDate === iso) ||
                        (regMode === 'multiple' && multiDates.includes(iso));
                      return (
                        <tr key={day} className={selected ? 'reg-row-selected' : ''}>
                          <td><strong>{day} Oct</strong></td>
                          <td>{info.in || '—'}</td>
                          <td>{info.out || '—'}</td>
                          <td>{info.hours || '—'}</td>
                          <td>
                            <span className={`status-badge ${info.status}`}>
                              {info.status}
                            </span>
                          </td>
                          <td className="reg-action-cell">
                            {pending ? (
                              <span className="pill-amber reg-pending-pill">{pending.status}</span>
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
                                    setIntervalFrom(iso);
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
                      <input type="date" value={singleDate} onChange={(e) => setSingleDate(e.target.value)} required />
                    </label>
                  )}

                  {regMode === 'multiple' && (
                    <div>
                      <label>
                        Add Dates
                        <div className="reg-multi-picker-row">
                          <input type="date" value={multiDateInput} onChange={(e) => setMultiDateInput(e.target.value)} />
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
                        <input type="date" value={intervalFrom} onChange={(e) => setIntervalFrom(e.target.value)} required />
                      </label>
                      <label>
                        To Date
                        <input type="date" value={intervalTo} min={intervalFrom} onChange={(e) => setIntervalTo(e.target.value)} required />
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

                  <button type="submit" className="btn-primary">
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
                <CalendarDays size={16} className="txt-blue" /> Full Monthly Calendar — October 2026
              </h3>
              <div className="cal-legend-inline">
                <span className="legend-dot-pill fixed">Present</span>
                <span className="legend-dot-pill optional">Late</span>
                <span className="legend-dot-pill red">Absent</span>
                <span className="legend-dot-pill blue">Leave</span>
                <span className="legend-dot-pill purple">Holiday</span>
              </div>
            </div>
            <div className="full-cal-split">
              <div className="full-cal-grid-wrap">
                <div className="cal-grid cal-weekdays">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
                <div className="cal-grid cal-heatmap-days">
                  {[28, 29, 30].map((d) => (
                    <span key={`p-${d}`} className="cal-tile muted">{d}</span>
                  ))}
                  {ATTENDANCE_CALENDAR_OCT.map((cell) => (
                    <button
                      key={cell.day}
                      type="button"
                      className={`cal-tile ${dayTileClass(cell.status)} ${selectedCalDay?.day === cell.day ? 'selected' : ''}`}
                      onClick={() => setSelectedCalDay(cell)}
                    >
                      {cell.day}
                    </button>
                  ))}
                </div>
              </div>
              {selectedCalDay && (
                <div className="full-cal-inspector">
                  <span className="pill-blue-soft">{selectedCalDay.day} October 2026</span>
                  <h4 style={{ margin: '8px 0' }}>{selectedCalDay.note}</h4>
                  <div className="kv-grid">
                    <div><span>Status</span><strong style={{ textTransform: 'capitalize' }}>{selectedCalDay.status}</strong></div>
                    <div><span>Check-In</span><strong>{selectedCalDay.inTime}</strong></div>
                    <div><span>Check-Out</span><strong>{selectedCalDay.outTime}</strong></div>
                    <div><span>Duration</span><strong>{selectedCalDay.hours}</strong></div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="hrms-card">
            <div className="viewall-toolbar">
              <div className="viewall-top-select-tab">
                <button
                  type="button"
                  className={`select-all-top-tab ${allVisibleSelected ? 'active' : ''}`}
                  onClick={toggleSelectAllTab}
                >
                  <CheckSquare size={15} />
                  <span>Select All ({selectedRowIds.length}/{filteredLogs.length})</span>
                </button>
                <div className="tab-pills">
                  {['All', 'Present', 'Late', 'Absent', 'Holiday'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={statusFilter === f ? 'active' : ''}
                      onClick={() => setStatusFilter(f)}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="city-filter-panel">
                <div className="tab-pills">
                  <button type="button" className={cityMode === 'one' ? 'active' : ''} onClick={() => setCityMode('one')}>
                    One City
                  </button>
                  <button type="button" className={cityMode === 'multiple' ? 'active' : ''} onClick={() => setCityMode('multiple')}>
                    Multiple Cities
                  </button>
                </div>

                {cityMode === 'one' ? (
                  <select value={oneCity} onChange={(e) => setOneCity(e.target.value)} className="city-select">
                    {ALL_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                ) : (
                  <div className="multi-city-checks">
                    {ALL_CITIES.map((c) => (
                      <label key={c} className="multi-city-pill">
                        <input type="checkbox" checked={selectedCities.includes(c)} onChange={() => toggleMultiCity(c)} />
                        <span>{c}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="table-scroll-wrap">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th style={{ width: 40 }}>
                      <input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectAllTab} aria-label="Select All" />
                    </th>
                    <th>Date &amp; Day</th>
                    <th>Holiday</th>
                    <th>Location / City</th>
                    <th>Multiple Check-Ins (Checkboxes)</th>
                    <th>Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((row) => (
                    <tr key={row.id} className={selectedRowIds.includes(row.id) ? 'row-selected' : ''}>
                      <td>
                        <input type="checkbox" checked={selectedRowIds.includes(row.id)} onChange={() => toggleRowSelect(row.id)} />
                      </td>
                      <td>
                        <strong>{row.date}</strong>
                        <div className="muted-xs">{row.day}</div>
                      </td>
                      <td>
                        {row.holiday !== '—' ? (
                          <div>
                            <strong>{row.holiday}</strong>{' '}
                            <span className={row.holidayType === 'Optional' ? 'pill-amber' : 'pill-green'}>
                              {row.holidayType}
                            </span>
                          </div>
                        ) : (
                          <span className="muted-xs">—</span>
                        )}
                      </td>
                      <td>
                        <strong>{row.city}</strong>
                        <div className="muted-xs"><MapPin size={11} /> {row.location}</div>
                      </td>
                      <td>
                        {row.multipleCheckIns?.length ? (
                          <div className="multi-checkin-stack">
                            {row.multipleCheckIns.map((mc) => (
                              <label key={mc.id} className="multi-checkin-cb">
                                <input
                                  type="checkbox"
                                  checked={Boolean(checkedPunches[mc.id])}
                                  onChange={() => toggleCheckInBox(mc.id)}
                                />
                                <span>{mc.label}</span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <span className="muted-xs">Holiday</span>
                        )}
                      </td>
                      <td><strong>{row.work}</strong></td>
                      <td>
                        <span
                          className={
                            row.status === 'Present'
                              ? 'pill-green'
                              : row.status === 'Late' || row.status === 'Optional Holiday'
                              ? 'pill-amber'
                              : row.status === 'Holiday'
                              ? 'pill-blue-soft'
                              : 'pill-red'
                          }
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
