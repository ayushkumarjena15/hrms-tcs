import React from 'react';
import { getEmployment } from '../../utils/myTeam';

const ATTENDANCE_STATUSES = [
  { key: 'Present', label: 'Present', color: '#0aac23', ink: '#ffffff', badge: 'present' },
  { key: 'Late', label: 'Late', color: '#fbb315', ink: '#0b0b0b', badge: 'late' },
  { key: 'On Leave', label: 'On leave', color: '#6a4ce2', ink: '#ffffff', badge: 'holiday' },
];
const OTHER_STATUS = { key: 'Other', label: 'Not in', color: '#64748b', ink: '#ffffff', badge: 'weeklyOff' };

const attendanceMeta = (status) => ATTENDANCE_STATUSES.find((s) => s.key === status) || OTHER_STATUS;

function AttendanceSplit({ rows }) {
  const parts = [...ATTENDANCE_STATUSES, OTHER_STATUS]
    .map((meta) => ({ ...meta, count: rows.filter((e) => attendanceMeta(e.status).key === meta.key).length }))
    .filter((part) => part.key !== 'Other' || part.count > 0);
  if (rows.length === 0) return <div className="admin-empty-box">No employees yet.</div>;

  return (
    <>
      <div className="cwd-split">
        {parts
          .filter((part) => part.count > 0)
          .map((part) => {
            const share = Math.round((part.count / rows.length) * 100);
            const text = `${part.label}: ${part.count} of ${rows.length} (${share}%)`;
            return (
              <div
                key={part.key}
                className="cwd-split-part"
                style={{ flexGrow: part.count, background: part.color, color: part.ink }}
                tabIndex={0}
                role="img"
                aria-label={text}
              >
                {share >= 12 && <span>{share}%</span>}
                <span className="cwd-tip" role="tooltip">{text}</span>
              </div>
            );
          })}
      </div>
      <ul className="cwd-legend">
        {parts.map((part) => (
          <li key={part.key}>
            <i style={{ background: part.color }} />
            {part.label}
            <strong>{part.count}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}

/** How many people are present, late, on leave or not in today. People who have left are not counted. */
export default function AttendanceToday({ title, employees, offboardingRequests = [] }) {
  const active = employees.filter((e) => getEmployment(offboardingRequests.find((r) => r.employeeId === e.id)) !== 'exited');
  return (
    <div className="hrms-card">
      <div className="card-head">
        <h3>{title} ({active.length})</h3>
      </div>
      <AttendanceSplit rows={active} />
      <p className="cwd-note">Today, from punches and approved leave.</p>
    </div>
  );
}
