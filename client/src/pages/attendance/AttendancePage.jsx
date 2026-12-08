import React, { useState } from 'react';
import { MapPin, ArrowRight, Plus, CalendarRange, X } from 'lucide-react';
import { RocketWorkspaceArt } from '../../components/layout/BrandAssets';
import { COMPANY, OCTOBER_2026_DAYS } from '../../data/mockHrmsData';

function toOctIsoDate(day) {
  return `2026-10-${String(day).padStart(2, '0')}`;
}

function formatShortIsoDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function expandDateInterval(startIso, endIso, maxDays = 90) {
  if (!startIso || !endIso) return [];
  const sParts = startIso.split('-').map(Number);
  const eParts = endIso.split('-').map(Number);
  if (sParts.length !== 3 || eParts.length !== 3) return [];
  const startMs = Date.UTC(sParts[0], sParts[1] - 1, sParts[2]);
  const endMs = Date.UTC(eParts[0], eParts[1] - 1, eParts[2]);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) return [];

  const days = [];
  const dayMs = 86400000;
  const totalDays = Math.floor((endMs - startMs) / dayMs) + 1;
  if (totalDays > maxDays) return [];

  for (let i = 0; i < totalDays; i += 1) {
    const cur = new Date(startMs + i * dayMs);
    days.push(cur.toISOString().slice(0, 10));
  }
  return days;
}

const REG_MODE_OPTIONS = [
  { id: 'single', label: 'Single' },
  { id: 'multiple', label: 'Multiple' },
  { id: 'interval', label: 'Date Interval' },
];

export function PunchAndAttendanceView({
  persona,
  punchState,
  onPunchIn,
  onPunchOut,
  attendanceRegularizations,
  onSubmitRegularization,
  onWithdrawRegularization,
  onShowToast,
}) {
  const [regMode, setRegMode] = useState('single');
  const [singleDate, setSingleDate] = useState('2026-10-03');
  const [multiDateDraft, setMultiDateDraft] = useState('2026-10-08');
  const [multiDates, setMultiDates] = useState(['2026-10-03', '2026-10-07']);
  const [intervalStart, setIntervalStart] = useState('2026-10-05');
  const [intervalEnd, setIntervalEnd] = useState('2026-10-08');
  const [intervalPickStep, setIntervalPickStep] = useState('start');
  const [regSession, setRegSession] = useState('Missed Check-Out');
  const [regularizeNote, setRegularizeNote] = useState('');
  const [localRegHistory, setLocalRegHistory] = useState([]);

  const regHistory = Array.isArray(attendanceRegularizations)
    ? attendanceRegularizations
    : localRegHistory;

  const octEntries = Object.entries(OCTOBER_2026_DAYS).slice(0, 14);
  const intervalDates = expandDateInterval(intervalStart, intervalEnd);
  const isIntervalInvalid =
    Boolean(intervalStart && intervalEnd) && intervalEnd < intervalStart;

  const pendingByDate = {};
  regHistory.forEach((item) => {
    item.dates.forEach((d) => {
      pendingByDate[d] = item;
    });
  });

  const handleAddMultiDate = (isoDate) => {
    if (!isoDate) return;
    if (multiDates.includes(isoDate)) {
      onShowToast(`${formatShortIsoDate(isoDate)} is already selected`);
      return;
    }
    setMultiDates((prev) => [...prev, isoDate].sort());
  };

  const handleToggleMultiDate = (isoDate) => {
    setMultiDates((prev) =>
      prev.includes(isoDate)
        ? prev.filter((d) => d !== isoDate)
        : [...prev, isoDate].sort()
    );
  };

  const handleRowRegularizeClick = (isoDate) => {
    if (regMode === 'single') {
      setSingleDate(isoDate);
      return;
    }
    if (regMode === 'multiple') {
      handleToggleMultiDate(isoDate);
      return;
    }
    if (intervalPickStep === 'start') {
      setIntervalStart(isoDate);
      if (intervalEnd && isoDate > intervalEnd) {
        setIntervalEnd(isoDate);
      }
      setIntervalPickStep('end');
    } else {
      if (intervalStart && isoDate < intervalStart) {
        setIntervalEnd(intervalStart);
        setIntervalStart(isoDate);
      } else {
        setIntervalEnd(isoDate);
      }
      setIntervalPickStep('start');
    }
  };

  const handleRegularizeSubmit = (e) => {
    e.preventDefault();
    const note = regularizeNote.trim();
    if (!note) return;

    let targetDates = [];
    let summaryLabel = '';

    if (regMode === 'single') {
      if (!singleDate) {
        onShowToast('Please choose a date for Single regularization');
        return;
      }
      targetDates = [singleDate];
      summaryLabel = formatShortIsoDate(singleDate);
    } else if (regMode === 'multiple') {
      if (multiDates.length === 0) {
        onShowToast('Select at least one date for Multiple regularization');
        return;
      }
      targetDates = [...multiDates].sort();
      summaryLabel = `${targetDates.length} date${targetDates.length > 1 ? 's' : ''} (${targetDates
        .slice(0, 2)
        .map(formatShortIsoDate)
        .join(', ')}${targetDates.length > 2 ? ` +${targetDates.length - 2}` : ''})`;
    } else {
      if (isIntervalInvalid || intervalDates.length === 0) {
        onShowToast('Please choose a valid From and To date interval (max 90 days)');
        return;
      }
      targetDates = intervalDates;
      summaryLabel = `${formatShortIsoDate(intervalStart)} → ${formatShortIsoDate(
        intervalEnd
      )} (${intervalDates.length} day${intervalDates.length > 1 ? 's' : ''})`;
    }

    const modeMeta = REG_MODE_OPTIONS.find((m) => m.id === regMode)?.label || regMode;
    const newEntry = {
      id: `REG-${Date.now()}`,
      employeeId: persona?.id || 'EMP1001',
      mode: regMode,
      modeLabel: modeMeta,
      dates: targetDates,
      summary: summaryLabel,
      session: regSession,
      reason: note,
      status: 'Pending',
    };

    if (onSubmitRegularization) {
      onSubmitRegularization(newEntry);
    } else {
      setLocalRegHistory((prev) => [newEntry, ...prev]);
      onShowToast(`${modeMeta} regularization submitted: ${summaryLabel}`);
    }
    setRegularizeNote('');
  };

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Punch In / Punch Out & Attendance</h2>
          <p>{COMPANY.shift} · {COMPANY.officeAddress}</p>
        </div>
      </div>

      <div className="hrms-card checkin-hero-card">
        <div className="checkin-hero-left">
          <div className="hero-date-row">
            <strong>Wed, 11 Nov 2026</strong>
            <span className="pill-blue-soft">{COMPANY.shift}</span>
          </div>
          <div className="hero-stats-row">
            <div><span>First Check In</span><strong>{punchState.checkInTime || '—'}</strong></div>
            <div><span>Last Check Out</span><strong>{punchState.checkOutTime || '—'}</strong></div>
            <div><span>Total Working Hours</span><strong>{punchState.totalHours || '00h 00m'}</strong></div>
          </div>
          <div className="dark-pill-bar">
            {punchState.isCheckedIn ? (
              <button type="button" className="white-pill-btn danger-text" onClick={onPunchOut}>
                Check Out <ArrowRight size={15} />
              </button>
            ) : (
              <button type="button" className="white-pill-btn" onClick={onPunchIn}>
                Check In <ArrowRight size={15} />
              </button>
            )}
            <span className="pill-bar-status">
              <MapPin size={14} /> {persona.workLocation} · {punchState.isCheckedIn ? 'Active Shift' : 'Not Checked In'}
            </span>
          </div>
        </div>
        <div className="checkin-hero-art">
          <RocketWorkspaceArt />
        </div>
      </div>

      <div className="two-col-grid reg-split-grid">
        <div className="hrms-card">
          <div className="card-head reg-card-head">
            <div>
              <h3>October 2026 Attendance Logs</h3>
              <p className="muted-sm">Regularize directly behind Status using Single, Multiple, or Date Interval</p>
            </div>
            <div className="tab-pills reg-mode-pills" role="tablist" aria-label="Regularization selection mode">
              {REG_MODE_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={regMode === m.id}
                  className={regMode === m.id ? 'active' : ''}
                  onClick={() => setRegMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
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
                  <th>Regularization</th>
                </tr>
              </thead>
              <tbody>
                {octEntries.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <div className="admin-empty-box">
                        No attendance logs recorded yet. Check in above or submit a regularization request on the right.
                      </div>
                    </td>
                  </tr>
                ) : (
                  octEntries.map(([day, info]) => {
                  const isoDate = toOctIsoDate(day);
                  const pendingReq = pendingByDate[isoDate];
                  const isSingleSelected = regMode === 'single' && singleDate === isoDate;
                  const isMultiSelected = regMode === 'multiple' && multiDates.includes(isoDate);
                  const isIntervalSelected = regMode === 'interval' && intervalDates.includes(isoDate);
                  const isRowSelected =
                    !pendingReq && (isSingleSelected || isMultiSelected || isIntervalSelected);

                  let actionLabel = 'Single Pick';
                  if (regMode === 'single') {
                    actionLabel = isSingleSelected ? 'Selected' : 'Regularize';
                  } else if (regMode === 'multiple') {
                    actionLabel = isMultiSelected ? 'Added' : '+ Multi';
                  } else {
                    if (isoDate === intervalStart && isoDate === intervalEnd) {
                      actionLabel = 'From / To';
                    } else if (isoDate === intervalStart) {
                      actionLabel = 'From Date';
                    } else if (isoDate === intervalEnd) {
                      actionLabel = 'To Date';
                    } else if (isIntervalSelected) {
                      actionLabel = 'In Interval';
                    } else {
                      actionLabel = intervalPickStep === 'start' ? 'Set From' : 'Set To';
                    }
                  }

                  return (
                    <tr key={day} className={isRowSelected ? 'reg-row-selected' : ''}>
                      <td>{day} Oct 2026</td>
                      <td>{info.in || '—'}</td>
                      <td>{info.out || '—'}</td>
                      <td>{info.hours || '—'}</td>
                      <td>
                        <span className={`status-badge ${info.status}`}>
                          {info.note || info.status}
                        </span>
                      </td>
                      <td className="reg-action-cell">
                        {pendingReq ? (
                          <span
                            className="pill-amber reg-pending-pill"
                            title={`${pendingReq.modeLabel} · ${pendingReq.session}: ${pendingReq.reason}`}
                          >
                            Pending · {pendingReq.modeLabel}
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={`btn-xs reg-row-btn ${isRowSelected ? 'active' : ''}`}
                            onClick={() => handleRowRegularizeClick(isoDate)}
                          >
                            {actionLabel}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="hrms-card">
          <div className="card-head reg-card-head">
            <div>
              <h3>Request Attendance Regularization</h3>
              <p className="muted-sm">Choose Single, Multiple, or Date Interval punch correction</p>
            </div>
            <span className="pill-blue-soft reg-mode-badge">
              <CalendarRange size={13} /> {REG_MODE_OPTIONS.find((m) => m.id === regMode)?.label}
            </span>
          </div>

          <div className="tab-pills reg-form-tabs" role="tablist" aria-label="Regularization request type">
            {REG_MODE_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={regMode === m.id}
                className={regMode === m.id ? 'active' : ''}
                onClick={() => setRegMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <form className="modal-form reg-form" onSubmit={handleRegularizeSubmit}>
            {regMode === 'single' && (
              <label>
                Select Date (Single)
                <input
                  type="date"
                  value={singleDate}
                  onChange={(e) => setSingleDate(e.target.value)}
                  required
                />
              </label>
            )}

            {regMode === 'multiple' && (
              <div className="reg-mode-box">
                <label>
                  Add Multiple Dates
                  <div className="reg-multi-input-row">
                    <input
                      type="date"
                      value={multiDateDraft}
                      onChange={(e) => setMultiDateDraft(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-outline btn-sm"
                      onClick={() => handleAddMultiDate(multiDateDraft)}
                    >
                      <Plus size={14} /> Add Date
                    </button>
                  </div>
                </label>
                <div className="reg-chip-list">
                  {multiDates.length === 0 ? (
                    <span className="muted-sm">
                      No dates added yet. Click &quot;+ Multi&quot; behind Status or use &quot;+ Add Date&quot;.
                    </span>
                  ) : (
                    multiDates.map((d) => (
                      <span key={d} className="reg-date-chip">
                        {formatShortIsoDate(d)}
                        <button
                          type="button"
                          aria-label={`Remove ${formatShortIsoDate(d)}`}
                          onClick={() => handleToggleMultiDate(d)}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}

            {regMode === 'interval' && (
              <div className="reg-mode-box">
                <div className="two-col-mini">
                  <label>
                    From Date
                    <input
                      type="date"
                      value={intervalStart}
                      onChange={(e) => {
                        setIntervalStart(e.target.value);
                        setIntervalPickStep('end');
                      }}
                      required
                    />
                  </label>
                  <label>
                    To Date
                    <input
                      type="date"
                      value={intervalEnd}
                      onChange={(e) => {
                        setIntervalEnd(e.target.value);
                        setIntervalPickStep('start');
                      }}
                      required
                    />
                  </label>
                </div>
                <div className="reg-interval-meta">
                  {isIntervalInvalid ? (
                    <span className="reg-error-text">To Date must be on or after From Date.</span>
                  ) : intervalDates.length === 0 ? (
                    <span className="reg-error-text">Interval cannot exceed 90 days.</span>
                  ) : (
                    <span className="pill-blue-soft">
                      {intervalDates.length} day{intervalDates.length > 1 ? 's' : ''} in interval (
                      {formatShortIsoDate(intervalStart)} – {formatShortIsoDate(intervalEnd)})
                    </span>
                  )}
                </div>
              </div>
            )}

            <label>
              Regularization Type
              <select value={regSession} onChange={(e) => setRegSession(e.target.value)}>
                <option value="Missed Check-In">Missed Check-In (09:30 AM)</option>
                <option value="Missed Check-Out">Missed Check-Out (06:30 PM)</option>
                <option value="Full Day / Both Punches">Full Day / Both Punches</option>
                <option value="Client Site / On Duty">Client Site / On Duty</option>
              </select>
            </label>

            <label>
              Reason / Missed Punch Note
              <textarea
                rows="3"
                placeholder="e.g., Client meeting at Gurgaon site, missed biometric punch-in..."
                value={regularizeNote}
                onChange={(e) => setRegularizeNote(e.target.value)}
                required
              />
            </label>

            <button type="submit" className="btn-primary">
              Submit {REG_MODE_OPTIONS.find((m) => m.id === regMode)?.label} Regularization
            </button>
          </form>

          {regHistory.length > 0 && (
            <div className="reg-history-section">
              <div className="reg-history-head">
                <strong>Submitted Regularizations ({regHistory.length})</strong>
              </div>
              <div className="reg-history-list">
                {regHistory.map((item) => (
                  <div key={item.id} className="reg-history-item">
                    <div className="reg-history-top">
                      <span className="pill-blue-soft">{item.modeLabel}</span>
                      <span className="pill-amber">{item.status}</span>
                    </div>
                    <div className="reg-history-dates">{item.summary}</div>
                    <div className="reg-history-meta">
                      <span>{item.session}</span>
                      <span>·</span>
                      <span>{item.reason}</span>
                    </div>
                    <button
                      type="button"
                      className="btn-xs reg-withdraw-btn"
                      onClick={() => {
                        if (onWithdrawRegularization) {
                          onWithdrawRegularization(item);
                        } else {
                          setLocalRegHistory((prev) => prev.filter((r) => r.id !== item.id));
                          onShowToast(`Withdrew ${item.modeLabel.toLowerCase()} regularization request`);
                        }
                      }}
                    >
                      Withdraw
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminAttendanceMonitorView({ employees }) {
  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Organization Attendance Monitor</h2>
          <p>Live shift check-ins across Gurugram &amp; Remote employees.</p>
        </div>
      </div>
      <div className="hrms-card">
        <table className="hrms-table">
          <thead>
            <tr><th>Employee</th><th>Department</th><th>Location</th><th>Check-In Time</th><th>Status</th></tr>
          </thead>
          <tbody>
            {employees.length === 0 ? (
              <tr>
                <td colSpan="5">
                  <div className="admin-empty-box">No employee attendance records yet.</div>
                </td>
              </tr>
            ) : (
              employees.map((e) => (
                <tr key={e.id}>
                  <td><strong>{e.name}</strong> <span className="muted">({e.id})</span></td>
                  <td>{e.department}</td>
                  <td>{e.location}</td>
                  <td>{e.checkIn}</td>
                  <td>
                    <span className={`status-badge ${e.status === 'Present' ? 'present' : e.status === 'Late' ? 'late' : 'absent'}`}>
                      {e.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
