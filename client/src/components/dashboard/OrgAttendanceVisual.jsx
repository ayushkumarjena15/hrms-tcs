import React from 'react';

/** How many people are present, late, on leave or not in today. */
export default function OrgAttendanceVisual({ employees }) {
  const present = employees.filter((e) => e.status === 'Present').length;
  const late = employees.filter((e) => e.status === 'Late').length;
  const onLeave = employees.filter((e) => e.status === 'On Leave').length;
  const staffCount = employees.length;
  const total = staffCount || 1;
  const pctNum = (val) => (val / total) * 100;

  const items = [
    { key: 'present', label: 'Present', value: present, color: '#16a34a', soft: '#dcfce7' },
    { key: 'late', label: 'Late', value: late, color: '#f59e0b', soft: '#fef3c7' },
    { key: 'onLeave', label: 'On Leave', value: onLeave, color: '#ef4444', soft: '#fee2e2' },
    { key: 'away', label: 'Not In', value: staffCount - present - late - onLeave, color: '#94a3b8', soft: '#f1f5f9' },
  ];

  return (
    <div className="att-bar-widget">
      <div className="att-summary-strip">
        <div className="att-total-box">
          <strong>{staffCount}</strong>
          <span>Active Staff</span>
        </div>
        <span className="pill-green">
          {staffCount ? Math.round(((present + late) / staffCount) * 100) : 0}% Checked In
        </span>
      </div>

      <div className="att-stacked-track">
        {items.map((item) =>
          item.value > 0 ? (
            <div
              key={item.key}
              className="att-stacked-seg"
              style={{ width: `${pctNum(item.value)}%`, background: item.color }}
            />
          ) : null
        )}
      </div>

      <div className="att-capsule-grid">
        {items.map((item) => {
          const heightPct = item.value === 0 ? 0 : Math.max(16, Math.round(pctNum(item.value)));
          return (
            <div key={item.key} className="att-capsule-col">
              <strong className="att-cap-count">{item.value}</strong>
              <div className="att-cap-track" style={{ background: item.soft }}>
                <div className="att-cap-fill" style={{ height: `${heightPct}%`, background: item.color }} />
              </div>
              <span className="att-cap-pct">{pctNum(item.value).toFixed(0)}%</span>
              <span className="att-cap-lbl">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
