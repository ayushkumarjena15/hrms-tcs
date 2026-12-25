import React, { useEffect, useState } from 'react';
import PunchPlace from '../attendance/PunchPlace';

function getOffsetDateKey(offsetDays = 0) {
  const d = new Date();
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getShortDayLabel(offsetDays) {
  if (offsetDays === 0) return 'Today';
  if (offsetDays === -1) return 'Yesterday';
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function parseTimeMinutes(str) {
  const m = String(str || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const mer = m[3].toUpperCase();
  if (mer === 'AM' && hh === 12) hh = 0;
  if (mer === 'PM' && hh !== 12) hh += 12;
  return hh * 60 + mm;
}

function compactTime(str) {
  const m = String(str || '').trim().match(/^0?(\d{1,2}:\d{2})\s*(AM|PM)$/i);
  if (!m) return str || '—';
  return `${m[1]}${m[2][0].toLowerCase()}`;
}

function formatMinutesLabel(mins) {
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs}h ${String(rem).padStart(2, '0')}m`;
}

function buildThreeDayWorkBars(punchState, punchLogs = [], now = new Date()) {
  const nowLabel = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const raw = [-2, -1, 0].map((offset) => {
    const dateKey = getOffsetDateKey(offset);
    const dayLabel = getShortDayLabel(offset);
    const dayLogs = (punchLogs || []).filter((l) => l.punchDate === dateKey);
    const inLog = dayLogs.find((l) => l.action === 'Check-In');
    const outLog = dayLogs.find((l) => l.action === 'Check-Out');

    const inTime = offset === 0 ? punchState?.checkInTime || inLog?.time : inLog?.time;
    const outTime = offset === 0 ? punchState?.checkOutTime || outLog?.time : outLog?.time;
    let minutes = 0;
    let rangeLabel = '—';
    let tone = 'muted';
    let tooltip = `${dayLabel} (${dateKey}): No punch recorded`;

    if (inTime && outTime) {
      const start = parseTimeMinutes(inTime);
      const end = parseTimeMinutes(outTime);
      minutes = start !== null && end !== null ? Math.max(0, end - start) : 0;
      rangeLabel = `${compactTime(inTime)}–${compactTime(outTime)}`;
      tone = minutes >= 480 ? 'green' : minutes > 0 ? 'amber' : 'muted';
      tooltip = `${dayLabel} (${dateKey}): ${inTime} → ${outTime} (${formatMinutesLabel(minutes)})`;
    } else if (offset === 0 && inTime && punchState?.isCheckedIn) {
      const start = parseTimeMinutes(inTime);
      const end = parseTimeMinutes(nowLabel);
      minutes = start !== null && end !== null ? Math.max(0, end - start) : 0;
      rangeLabel = `${compactTime(inTime)}–Live`;
      tone = 'blue';
      tooltip = `${dayLabel} (${dateKey}): ${inTime} → Live (${formatMinutesLabel(minutes)})`;
    } else if (inTime) {
      rangeLabel = `${compactTime(inTime)}–?`;
      tone = 'amber';
      tooltip = `${dayLabel} (${dateKey}): Checked in at ${inTime} (missing check-out)`;
    }

    return {
      dateKey,
      dayLabel,
      minutes,
      hoursLabel: formatMinutesLabel(minutes),
      rangeLabel,
      tone,
      tooltip,
    };
  });

  const maxHours = Math.max(9, ...raw.map((r) => r.minutes / 60));
  return raw.map((item) => ({
    ...item,
    heightPct: item.minutes > 0 ? Math.max(14, Math.round((item.minutes / 60 / maxHours) * 100)) : 0,
  }));
}

/** Reusable daily 1-in/1-out Punch card with live clock and 3-day work-hours bars. */
export default function PunchInOutCard({
  punchState = {},
  punchLogs = [],
  isPunching = false,
  onTogglePunch,
  onNavigate,
  shiftLabel = 'General Shift',
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const hasPunchedInToday = punchState?.hasPunchedInToday ?? Boolean(punchState?.checkInTime);
  const hasPunchedOutToday = punchState?.hasPunchedOutToday ?? Boolean(punchState?.checkOutTime);
  const canPunchIn = punchState?.canPunchIn ?? !hasPunchedInToday;
  const canPunchOut = punchState?.canPunchOut ?? (hasPunchedInToday && !hasPunchedOutToday);
  const dailyLimitReached = punchState?.dailyLimitReached ?? (hasPunchedInToday && hasPunchedOutToday);
  const workBars = buildThreeDayWorkBars(punchState, punchLogs, now);

  return (
    <div className="hrms-card punch-card">
      <div className="card-head">
        <h3>Punch In / Punch Out</h3>
        <button type="button" className="card-link" onClick={() => onNavigate?.('attendance')}>
          View All
        </button>
      </div>

      <div className="punch-clock-strip">
        <span className="live-dot" />
        <span>{formattedTime}</span>
        <span className="clock-shift">{shiftLabel}</span>
      </div>

      <div className="punch-details">
        <div className="punch-row">
          <span>Today&apos;s Status</span>
          <strong className={dailyLimitReached ? 'txt-blue' : punchState.isCheckedIn ? 'txt-green' : 'txt-amber'}>
            {dailyLimitReached ? 'Completed Today' : punchState.isCheckedIn ? 'Checked In' : 'Not Punched In'}
          </strong>
        </div>
        <div className="punch-row">
          <span>Check In Time</span>
          <strong>{punchState.checkInTime || '—'}</strong>
        </div>
        <div className="punch-row">
          <span>Check Out Time</span>
          <strong>{punchState.checkOutTime || '—'}</strong>
        </div>
        <div className="punch-row">
          <span>Location</span>
          {hasPunchedInToday && punchLogs[0] ? (
            <PunchPlace log={punchLogs[0]} />
          ) : (
            <strong className="loc-val">{isPunching ? 'Finding your location…' : 'Asked when you punch'}</strong>
          )}
        </div>
      </div>

      <div className="punch-actions">
        <button
          type="button"
          className={`punch-btn punch-in ${!canPunchIn || isPunching ? 'disabled-soft' : ''}`}
          onClick={() => onTogglePunch?.('Check-In')}
          disabled={!canPunchIn || isPunching}
          title={hasPunchedInToday ? 'Only one Punch In is allowed per day' : undefined}
        >
          Punch In
        </button>
        <button
          type="button"
          className={`punch-btn punch-out ${!canPunchOut || isPunching ? 'disabled-soft' : ''}`}
          onClick={() => onTogglePunch?.('Check-Out')}
          disabled={!canPunchOut || isPunching}
          title={
            hasPunchedOutToday
              ? 'Only one Punch Out is allowed per day'
              : !hasPunchedInToday
              ? 'Punch In first before punching out'
              : undefined
          }
        >
          Punch Out
        </button>
      </div>

      <div className="punch-3day-wrap" aria-label="Work hours from check in to check out for today and last two days">
        <div className="punch-3day-head">
          <span>Work Hours (In &rarr; Out)</span>
          <span className="punch-3day-sub">Last 3 Days</span>
        </div>
        <div className="punch-3day-bars">
          {workBars.map((bar) => (
            <div key={bar.dateKey} className="punch-3day-col" title={bar.tooltip}>
              <strong className="punch-3day-hrs">{bar.hoursLabel}</strong>
              <div className="punch-3day-track">
                <div
                  className={`punch-3day-fill ${bar.tone}`}
                  style={{ height: `${bar.heightPct}%` }}
                />
              </div>
              <span className="punch-3day-day">{bar.dayLabel}</span>
              <span className="punch-3day-range">{bar.rangeLabel}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="punch-footer-note">
        {dailyLimitReached
          ? '1 Punch In & 1 Punch Out completed today'
          : `Last Punch Out : ${punchState.lastPunchOut || '—'}`}
      </div>
    </div>
  );
}
