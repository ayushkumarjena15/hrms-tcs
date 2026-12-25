import React from 'react';

const TARGET_HOURS = 9;
const FULL_BAR_MINUTES = 10 * 60;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Hours really worked in the running week. Saturday and Sunday appear only when the person worked. */
export default function WeeklyHoursCard({ days }) {
  const bars = days.map((day, i) => ({ ...day, name: WEEKDAYS[i] })).filter((d) => !d.isWeekend || d.workedMinutes !== null);

  return (
    <div className="hrms-card">
      <div className="card-head">
        <h3>Weekly Work Hours</h3>
        <span className="pill-blue-soft">Target: {TARGET_HOURS}h / day</span>
      </div>
      <div className="bar-chart-wrap" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
        {bars.map((d) => (
          <div key={d.ymd} className="bar-col" title={d.note}>
            <div className={`bar-val ${d.workedMinutes === null ? 'bar-val-none' : ''}`}>{d.worked}</div>
            <div className="bar-track">
              <div
                className={`bar-fill ${d.status === 'late' ? 'bar-amber' : 'bar-green'}`}
                style={{ height: `${Math.min(100, ((d.workedMinutes || 0) / FULL_BAR_MINUTES) * 100)}%` }}
              />
            </div>
            <div className="bar-lbl">
              {d.name} {d.day}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
