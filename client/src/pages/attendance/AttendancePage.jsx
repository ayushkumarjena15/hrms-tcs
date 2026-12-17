import React, { useEffect, useState } from 'react';
import {
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  Settings2,
  ShieldAlert,
  Sparkles,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { isAdminRole, isApproverRole } from '../../data/demoAccounts';
import {
  ATTENDANCE_CALENDAR_OCT,
  ATTENDANCE_LOG_ROWS,
  WEEKLY_ATTENDANCE_BARS,
} from '../../data/mockHrmsData';

const ALL_CITIES = ['Gurugram', 'Bengaluru', 'Mumbai'];

function dayClass(status) {
  if (status === 'present') return 'cal-present';
  if (status === 'late') return 'cal-late';
  if (status === 'absent') return 'cal-absent';
  if (status === 'leave') return 'cal-leave';
  if (status === 'holiday') return 'cal-holiday';
  return 'cal-off';
}

export default function AttendancePage({
  activeSub = '',
  personaKey = 'employee',
  punchState,
  punchLogs = [],
  onTogglePunch,
  attendanceConfig = { regularizationEnabled: true, allowSingle: true, allowMultiple: true, allowInterval: true, maxWindowHours: 48 },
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
  const [cityMode, setCityMode] = useState('multiple'); // 'one' | 'multiple'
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

  // Admin Policy Command Input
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
    if (allVisibleSelected) {
      setSelectedRowIds([]);
    } else {
      setSelectedRowIds(filteredLogs.map((r) => r.id));
    }
  };

  const toggleRowSelect = (id) => {
    setSelectedRowIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
      payload = { mode: 'single', modeLabel: 'Single Date', dates: [singleDate], summary: singleDate, session, reason: reason.trim() };
    } else if (regMode === 'multiple') {
      if (multiDates.length === 0) return;
      payload = { mode: 'multiple', modeLabel: `Multiple (${multiDates.length} dates)`, dates: multiDates, summary: multiDates.join(', '), session, reason: reason.trim() };
    } else {
      payload = { mode: 'interval', modeLabel: 'Date Interval', dates: [intervalFrom, intervalTo], summary: `${intervalFrom} to ${intervalTo}`, session, reason: reason.trim() };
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
          <h2>Attendance, Full Calendar &amp; Multi-City Logs</h2>
          <p>
            Biometric punches, View-All multi-city check-in verification, Full Monthly Calendar, and configurable regularization rules.
          </p>
        </div>
        <div className="module-actions-row">
          <div className="subtab-bar">
            <button
              type="button"
              className={tab === 'overview' ? 'subtab-btn active' : 'subtab-btn'}
              onClick={() => setTab('overview')}
            >
              <CalendarCheck2 size={14} /> Overview &amp; Regularize
            </button>
            <button
              type="button"
              className={tab === 'view-all' ? 'subtab-btn active' : 'subtab-btn'}
              onClick={() => setTab('view-all')}
            >
              <CalendarDays size={14} /> View All &amp; Full Calendar
            </button>
          </div>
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
        </div>
      </div>

      {tab === 'overview' ? (
        <>
          {/* Admin Configurable Regularization Policy Engine */}
          {isAdmin && (
            <div className="hrms-card admin-rule-command-card">
              <div className="card-head">
                <h3>
                  <Settings2 size={16} className="txt-blue" /> Attendance Regularization Policy Configurator (Admin)
                </h3>
                <button
                  type="button"
                  className={attendanceConfig.regularizationEnabled ? 'btn-primary btn-xs-pad' : 'btn-outline btn-xs'}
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
                  {attendanceConfig.regularizationEnabled
                    ? 'Status: ENABLED (Click to Disable)'
                    : 'Status: DISABLED (Click to Enable)'}
                </button>
              </div>

              <div className="reg-config-grid">
                <label className="reg-toggle-chip">
                  <input
                    type="checkbox"
                    checked={Boolean(attendanceConfig.allowSingle)}
                    onChange={(e) =>
                      onSaveAttendanceConfig?.({ ...attendanceConfig, allowSingle: e.target.checked })
                    }
                  />
                  <span>Allow Single Date</span>
                </label>
                <label className="reg-toggle-chip">
                  <input
                    type="checkbox"
                    checked={Boolean(attendanceConfig.allowMultiple)}
                    onChange={(e) =>
                      onSaveAttendanceConfig?.({ ...attendanceConfig, allowMultiple: e.target.checked })
                    }
                  />
                  <span>Allow Multiple Dates</span>
                </label>
                <label className="reg-toggle-chip">
                  <input
                    type="checkbox"
                    checked={Boolean(attendanceConfig.allowInterval)}
                    onChange={(e) =>
                      onSaveAttendanceConfig?.({ ...attendanceConfig, allowInterval: e.target.checked })
                    }
                  />
                  <span>Allow Date Interval</span>
                </label>
                <label className="reg-window-select">
                  <span>Allowed Window (Hrs):</span>
                  <select
                    value={attendanceConfig.maxWindowHours || 48}
                    onChange={(e) =>
                      onSaveAttendanceConfig?.({
                        ...attendanceConfig,
                        maxWindowHours: Number(e.target.value),
                      })
                    }
                  >
                    <option value={24}>24 Hours</option>
                    <option value={48}>48 Hours</option>
                    <option value={72}>72 Hours</option>
                    <option value={168}>7 Days (168h)</option>
                  </select>
                </label>
              </div>

              <form className="command-bar-form" onSubmit={handleCommandSubmit}>
                <Terminal size={16} className="txt-blue" />
                <input
                  type="text"
                  placeholder='Enter policy command (e.g. "disable regularization", "enable regularization", "set 72h", "disable interval")'
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                />
                <button type="submit" className="btn-primary btn-xs-pad">
                  Apply Command
                </button>
              </form>
              <div className="muted-xs" style={{ marginTop: 6 }}>
                Active Policy: {attendanceConfig.policyNote}
              </div>
            </div>
          )}

          {/* Live Status Card */}
          <div className="att-status-card hrms-card">
            <div className="att-status-block">
              <span className="muted-xs">Current Shift Status</span>
              <div className="att-status-value">
                <span className={`dot ${punchState.isCheckedIn ? 'dot-green' : 'dot-amber'}`} />
                <strong>{punchState.isCheckedIn ? 'Checked In (Active)' : 'Checked Out'}</strong>
              </div>
            </div>
            <div className="att-status-block">
              <span className="muted-xs">Today Check-In</span>
              <strong>{punchState.checkInTime || '—'}</strong>
            </div>
            <div className="att-status-block">
              <span className="muted-xs">Regularization Mode</span>
              <strong className={attendanceConfig.regularizationEnabled ? 'txt-green' : 'txt-red'}>
                {attendanceConfig.regularizationEnabled
                  ? `Enabled (${attendanceConfig.maxWindowHours || 48}h window)`
                  : 'Disabled by Company'}
              </strong>
            </div>
            <div className="att-status-block">
              <span className="muted-xs">Work Hours</span>
              <strong>{punchState.totalHours || '09h 02m avg'}</strong>
            </div>
          </div>

          <div className="att-two-col">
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
                <Clock size={16} className="muted-ico" />
              </div>
              <div className="punch-trail-list">
                {punchLogs.map((log, i) => (
                  <div key={log.id || i} className="punch-trail-row">
                    <span className={log.action === 'Check-In' ? 'pill-green' : 'pill-amber'}>
                      {log.action}
                    </span>
                    <strong>{log.time}</strong>
                    <span className="muted-sm">
                      <MapPin size={12} /> {log.location}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Configurable Regularization Section */}
          <div className="hrms-card reg-card">
            <div className="card-head">
              <h3>
                <CalendarCheck2 size={16} className="txt-blue" /> Attendance Regularization
              </h3>
              <div className="reg-mode-pills">
                {attendanceConfig.allowSingle && (
                  <button
                    type="button"
                    className={`reg-mode-btn ${regMode === 'single' ? 'active' : ''}`}
                    onClick={() => setRegMode('single')}
                    disabled={!attendanceConfig.regularizationEnabled}
                  >
                    Single Date
                  </button>
                )}
                {attendanceConfig.allowMultiple && (
                  <button
                    type="button"
                    className={`reg-mode-btn ${regMode === 'multiple' ? 'active' : ''}`}
                    onClick={() => setRegMode('multiple')}
                    disabled={!attendanceConfig.regularizationEnabled}
                  >
                    Multiple Dates
                  </button>
                )}
                {attendanceConfig.allowInterval && (
                  <button
                    type="button"
                    className={`reg-mode-btn ${regMode === 'interval' ? 'active' : ''}`}
                    onClick={() => setRegMode('interval')}
                    disabled={!attendanceConfig.regularizationEnabled}
                  >
                    Date Interval
                  </button>
                )}
              </div>
            </div>

            {!attendanceConfig.regularizationEnabled ? (
              <div className="reg-disabled-banner">
                <ShieldAlert size={18} />
                <div>
                  <strong>Attendance Regularization Disabled</strong>
                  <p>{attendanceConfig.policyNote || 'This organization does not permit post-punch regularization.'}</p>
                </div>
              </div>
            ) : (
              <form className="reg-form-grid" onSubmit={handleRegSubmit}>
                <div className="reg-inputs-col">
                  {regMode === 'single' && (
                    <label>
                      Select Date
                      <input type="date" value={singleDate} onChange={(e) => setSingleDate(e.target.value)} required />
                    </label>
                  )}

                  {regMode === 'multiple' && (
                    <div className="reg-multi-wrap">
                      <label>
                        Add Dates
                        <div className="reg-multi-add-row">
                          <input type="date" value={multiDateInput} onChange={(e) => setMultiDateInput(e.target.value)} />
                          <button type="button" className="btn-outline btn-xs-pad" onClick={handleAddMultiDate}>
                            + Add Date
                          </button>
                        </div>
                      </label>
                      <div className="reg-date-chips">
                        {multiDates.map((d) => (
                          <span key={d} className="reg-date-chip">
                            {d}
                            <button
                              type="button"
                              onClick={() => setMultiDates((prev) => prev.filter((x) => x !== d))}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {regMode === 'interval' && (
                    <div className="form-2col">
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
                    Session / Shift Window
                    <select value={session} onChange={(e) => setSession(e.target.value)}>
                      <option>Full Day (10:00 AM - 06:00 PM)</option>
                      <option>First Half (10:00 AM - 02:00 PM)</option>
                      <option>Second Half (02:00 PM - 06:00 PM)</option>
                      <option>Missed Check-In Correction</option>
                      <option>Missed Check-Out Correction</option>
                    </select>
                  </label>
                </div>

                <div className="reg-reason-col">
                  <label>
                    Reason for Regularization
                    <textarea
                      rows={3}
                      placeholder="e.g., Client visit, biometric sync delay, or WFH..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      required
                    />
                  </label>
                  <div className="reg-submit-row">
                    <span className="muted-xs">Window: {attendanceConfig.maxWindowHours || 48} hrs</span>
                    <button type="submit" className="btn-primary">
                      Submit Regularization Request
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="reg-history-wrap">
              <h4>Submitted Regularization Requests ({regularizations.length})</h4>
              {regularizations.length === 0 ? (
                <div className="admin-empty-box">No regularization requests submitted yet.</div>
              ) : (
                <table className="hrms-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Mode</th>
                      <th>Dates</th>
                      <th>Session</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {regularizations.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.id}</strong></td>
                        <td><span className="pill-blue-soft">{r.modeLabel}</span></td>
                        <td>{r.summary}</td>
                        <td>{r.session}</td>
                        <td>{r.reason}</td>
                        <td>
                          <span className={r.status === 'Approved' ? 'pill-green' : r.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                            {r.status}
                          </span>
                        </td>
                        <td>
                          <div className="action-btn-group">
                            {isApprover && r.status === 'Pending' && (
                              <>
                                <button
                                  type="button"
                                  className="btn-xs btn-approve"
                                  onClick={() => onUpdateRegularizationStatus?.(r.id, 'Approved')}
                                >
                                  <CheckCircle2 size={12} /> Accept
                                </button>
                                <button
                                  type="button"
                                  className="btn-xs btn-reject"
                                  onClick={() => onUpdateRegularizationStatus?.(r.id, 'Rejected')}
                                >
                                  <XCircle size={12} /> Reject
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              className="btn-outline btn-xs btn-danger-ghost"
                              onClick={() => onDeleteRegularization?.(r.id)}
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      ) : (
        /* VIEW ALL & FULL CALENDAR TAB */
        <div className="att-view-all-stack">
          {/* Interactive Full Monthly Calendar */}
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
                <div className="cal-weekdays">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
                <div className="cal-days-grid full-cal-cells">
                  {[1, 2, 3, 4].map((empty) => (
                    <span key={`e-${empty}`} className="cal-empty" />
                  ))}
                  {ATTENDANCE_CALENDAR_OCT.map((cell) => (
                    <button
                      key={cell.day}
                      type="button"
                      className={`cal-day full ${dayClass(cell.status)} ${selectedCalDay?.day === cell.day ? 'selected' : ''}`}
                      onClick={() => setSelectedCalDay(cell)}
                    >
                      <span>{cell.day}</span>
                      <small>{cell.hours !== '—' ? cell.hours : cell.status}</small>
                    </button>
                  ))}
                </div>
              </div>
              {selectedCalDay && (
                <div className="full-cal-inspector">
                  <span className="pill-blue-soft">{selectedCalDay.day} October 2026</span>
                  <h4>{selectedCalDay.note}</h4>
                  <div className="inspector-kv">
                    <div><span>Status</span><strong className="cap">{selectedCalDay.status}</strong></div>
                    <div><span>Check-In</span><strong>{selectedCalDay.inTime}</strong></div>
                    <div><span>Check-Out</span><strong>{selectedCalDay.outTime}</strong></div>
                    <div><span>Total Duration</span><strong>{selectedCalDay.hours}</strong></div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* View All Table with Top Select All Tab, Date, Holiday, Location, Multiple Check-ins Checkboxes, 1 or Multiple Cities */}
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
                <div className="filter-chips">
                  {['All', 'Present', 'Late', 'Absent', 'Holiday'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={statusFilter === f ? 'chip active' : 'chip'}
                      onClick={() => setStatusFilter(f)}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="city-filter-panel">
                <div className="city-mode-toggle">
                  <button
                    type="button"
                    className={cityMode === 'one' ? 'btn-primary btn-xs-pad' : 'btn-outline btn-xs'}
                    onClick={() => setCityMode('one')}
                  >
                    One City
                  </button>
                  <button
                    type="button"
                    className={cityMode === 'multiple' ? 'btn-primary btn-xs-pad' : 'btn-outline btn-xs'}
                    onClick={() => setCityMode('multiple')}
                  >
                    Multiple Cities
                  </button>
                </div>

                {cityMode === 'one' ? (
                  <select value={oneCity} onChange={(e) => setOneCity(e.target.value)} className="city-select">
                    {ALL_CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                ) : (
                  <div className="multi-city-checks">
                    {ALL_CITIES.map((c) => (
                      <label key={c} className="multi-city-pill">
                        <input
                          type="checkbox"
                          checked={selectedCities.includes(c)}
                          onChange={() => toggleMultiCity(c)}
                        />
                        <span>{c}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <table className="hrms-table">
              <thead>
                <tr>
                  <th style={{ width: 42 }}>
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllTab}
                      aria-label="Select All Attendance Rows"
                    />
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
                      <input
                        type="checkbox"
                        checked={selectedRowIds.includes(row.id)}
                        onChange={() => toggleRowSelect(row.id)}
                      />
                    </td>
                    <td>
                      <strong>{row.date}</strong>
                      <div className="muted-xs">{row.day}</div>
                    </td>
                    <td>
                      {row.holiday !== '—' ? (
                        <div>
                          <strong>{row.holiday}</strong>
                          <div>
                            <span className={row.holidayType === 'Optional' ? 'pill-amber' : 'pill-green-soft'}>
                              {row.holidayType}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span className="muted-xs">—</span>
                      )}
                    </td>
                    <td>
                      <strong>{row.city}</strong>
                      <div className="muted-xs">
                        <MapPin size={11} /> {row.location}
                      </div>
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
                        <span className="muted-xs">Holiday (No Punch)</span>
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
      )}
    </div>
  );
}
