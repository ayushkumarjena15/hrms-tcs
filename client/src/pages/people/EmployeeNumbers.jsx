import React from 'react';
import { CalendarOff, LogOut, UserCheck, UserPlus, Users } from 'lucide-react';

function countBy(rows, field) {
  const counts = new Map();
  rows.forEach((row) => {
    const key = row[field] || 'Not set';
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function HeadcountBars({ rows, field }) {
  const items = countBy(rows, field);
  const max = Math.max(1, ...items.map((i) => i.count));
  if (items.length === 0) return <div className="admin-empty-box">No active employees match these filters.</div>;

  return (
    <ul className="cwd-bars">
      {items.map((item) => {
        const share = Math.round((item.count / rows.length) * 100);
        return (
          <li key={item.label} className="cwd-bar-row" tabIndex={0}>
            <span className="cwd-bar-label">{item.label}</span>
            <span className="cwd-bar-plot">
              <span className="cwd-bar-fill" style={{ width: `${(item.count / max) * 88}%` }} />
              <strong>{item.count}</strong>
            </span>
            <span className="cwd-tip" role="tooltip">
              {item.label}: {item.count} active ({share}%)
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Numbers and charts above the employee list. Pressing a number shows those people in the list. */
export default function EmployeeNumbers({ staff, joiningCount, onShow, onNavigate }) {
  const active = staff.filter((e) => e.employment !== 'exited');
  const kpis = [
    { label: 'Total employees', value: staff.length, meta: `${staff.length - active.length} exited`, icon: Users, tone: 'blue', onClick: () => onShow('all') },
    { label: 'Active employees', value: active.length, meta: 'Includes people on notice', icon: UserCheck, tone: 'green', onClick: () => onShow('active') },
    { label: 'On leave', value: active.filter((e) => e.status === 'On Leave').length, meta: `of ${active.length} active`, icon: CalendarOff, tone: 'purple', onClick: () => onShow('leave') },
    { label: 'On notice', value: active.filter((e) => e.employment === 'notice').length, meta: 'Resignation in progress', icon: LogOut, tone: 'amber', onClick: () => onShow('notice') },
    { label: 'Joining', value: joiningCount, meta: 'Onboarding not finished', icon: UserPlus, tone: 'sky', onClick: () => onNavigate('onboarding') },
  ];

  return (
    <>
      <section className="kpi-grid cwd-kpis" aria-label="Employee summary">
        {kpis.map(({ label, value, meta, icon: Icon, tone, onClick }) => (
          <button key={label} type="button" className={`kpi-card kpi-${tone}`} onClick={onClick}>
            <span className={`kpi-icon-box ${tone}`}><Icon size={18} /></span>
            <span className="kpi-content">
              <span className="kpi-label">{label}</span>
              <strong className="kpi-value">{value}</strong>
              <span className="kpi-meta">{meta}</span>
            </span>
          </button>
        ))}
      </section>

      <section className="dash-row-3 cwd-charts" aria-label="Active employee breakdown">
        <div className="hrms-card">
          <div className="card-head"><h3>Active employees by department</h3></div>
          <HeadcountBars rows={active} field="department" />
        </div>
        <div className="hrms-card">
          <div className="card-head"><h3>Active employees by city</h3></div>
          <HeadcountBars rows={active} field="city" />
        </div>
        <div className="hrms-card">
          <div className="card-head"><h3>By employment type</h3></div>
          <HeadcountBars rows={active} field="employmentType" />
        </div>
      </section>
    </>
  );
}
