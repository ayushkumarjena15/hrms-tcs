import React, { useEffect, useState } from 'react';
import { buildRecentDays, getTodayYmd } from '../../utils/attendanceCalendar';
import PunchPlace from '../attendance/PunchPlace';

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

const DAY_NAMES = ['Today', 'Yesterday'];

/** Hours worked today and on the two days before, with approved corrections. */
function buildWorkBars(options) {
  const days = buildRecentDays(3, options);
  const longest = Math.max(9 * 60, ...days.map((d) => d.workedMinutes || 0));
  return days.map((d, i) => {
    const minutes = d.workedMinutes || 0;
    const isLive = d.isToday && Boolean(d.punch) && !d.punch.outTime;
    const range = d.punch && `${compactTime(d.punch.inTime)}–${isLive ? 'Live' : d.punch.outTime ? compactTime(d.punch.outTime) : '?'}`;
    return {
      ymd: d.ymd,
      punch: d.punch,
      name: DAY_NAMES[2 - i] || new Date(d.ymd).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' }),
      hours: formatMinutesLabel(minutes),
      range: range || '—',
      tone: isLive ? 'blue' : minutes >= 480 ? 'green' : d.punch ? 'amber' : 'muted',
      tooltip: d.note,
      height: minutes > 0 ? Math.max(14, Math.round((minutes / longest) * 100)) : 0,
    };
  });
}

/** Reusable daily 1-in/1-out Punch card with live clock and 3-day work-hours bars. */
export default function PunchInOutCard({
  punchState = {},
  punchLogs = [],
  regularizations = [],
  currentEmployeeId = '',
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
  const workBars = buildWorkBars({
    todayYmd: getTodayYmd(now),
    nowMinutes: now.getHours() * 60 + now.getMinutes(),
    punchState,
    punchLogs,
    regularizations,
    currentEmployeeId,
  });

  const { punch: todayPunch } = workBars.at(-1);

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
          <strong>{todayPunch?.inTime || '—'}</strong>
        </div>
        <div className="punch-row">
          <span>Check Out Time</span>
          <strong>{todayPunch?.outTime || '—'}</strong>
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
            <div key={bar.ymd} className="punch-3day-col" title={bar.tooltip}>
              <strong className="punch-3day-hrs">{bar.hours}</strong>
              <div className="punch-3day-track">
                <div
                  className={`punch-3day-fill ${bar.tone}`}
                  style={{ height: `${bar.height}%` }}
                />
              </div>
              <span className="punch-3day-day">{bar.name}</span>
              <span className="punch-3day-range">{bar.range}</span>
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
