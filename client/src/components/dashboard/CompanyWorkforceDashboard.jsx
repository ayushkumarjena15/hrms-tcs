import React, { useMemo, useRef, useState } from 'react';
import { CalendarOff, LogOut, Search, UserCheck, UserPlus, Users, Wallet } from 'lucide-react';

const ALL = 'All';

const ATTENDANCE_STATUSES = [
  { key: 'Present', label: 'Present', color: '#0aac23', ink: '#ffffff', badge: 'present' },
  { key: 'Late', label: 'Late', color: '#fbb315', ink: '#0b0b0b', badge: 'late' },
  { key: 'On Leave', label: 'On leave', color: '#6a4ce2', ink: '#ffffff', badge: 'holiday' },
];
const OTHER_STATUS = { key: 'Other', label: 'Other', color: '#64748b', ink: '#ffffff', badge: 'weeklyOff' };

const attendanceMeta = (status) => ATTENDANCE_STATUSES.find((s) => s.key === status) || OTHER_STATUS;

const EMPLOYMENT_LABELS = {
  active: { label: 'Active', className: 'pill-green' },
  notice: { label: 'On notice', className: 'pill-amber' },
  exited: { label: 'Exited', className: 'pill-muted' },
};

const TABS = [
  { key: 'all', label: 'All', match: () => true },
  { key: 'active', label: 'Active', match: (e) => e.employment !== 'exited' },
  { key: 'leave', label: 'On leave', match: (e) => e.employment !== 'exited' && e.status === 'On Leave' },
  { key: 'notice', label: 'On notice', match: (e) => e.employment === 'notice' },
  { key: 'exited', label: 'Exited', match: (e) => e.employment === 'exited' },
];

/**
 * Employee records carry no active/exited flag, so it is derived from offboarding:
 * exited = every level approved and the last working day is over;
 * on notice = any other resignation that was not rejected (still an active employee).
 */
function getEmployment(exitRequest) {
  if (!exitRequest || exitRequest.status.startsWith('Rejected')) return 'active';
  const lastDay = new Date(exitRequest.lastWorkingDay);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return exitRequest.status === 'Approved for Relieving' && lastDay < startOfToday ? 'exited' : 'notice';
}

const uniqueSorted = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

const formatRupees = (amount) => `₹${amount.toLocaleString('en-IN')}`;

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

function AttendanceSplit({ rows }) {
  const parts = [...ATTENDANCE_STATUSES, OTHER_STATUS]
    .map((meta) => ({ ...meta, count: rows.filter((e) => attendanceMeta(e.status).key === meta.key).length }))
    .filter((part) => part.key !== 'Other' || part.count > 0);
  if (rows.length === 0) return <div className="admin-empty-box">No active employees match these filters.</div>;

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

export default function CompanyWorkforceDashboard({
  employees = [],
  onboardingRecords = [],
  offboardingRequests = [],
  onNavigate,
}) {
  const [department, setDepartment] = useState(ALL);
  const [city, setCity] = useState(ALL);
  const [tab, setTab] = useState('active');
  const [query, setQuery] = useState('');
  const tableRef = useRef(null);

  const staff = useMemo(
    () =>
      employees.map((emp) => {
        // Requests arrive newest first, so this is the latest resignation.
        const exitRequest = offboardingRequests.find((r) => r.employeeId === emp.id);
        return { ...emp, employment: getEmployment(exitRequest), lastWorkingDay: exitRequest?.lastWorkingDay };
      }),
    [employees, offboardingRequests]
  );

  const inScope = (row) =>
    (department === ALL || row.department === department) && (city === ALL || row.city === city);

  const scoped = staff.filter(inScope);
  const active = scoped.filter((e) => e.employment !== 'exited');
  const onLeave = active.filter((e) => e.status === 'On Leave');
  const onNotice = active.filter((e) => e.employment === 'notice');
  const exitedCount = scoped.length - active.length;
  const joining = onboardingRecords.filter((r) => r.status !== 'Completed' && inScope(r));
  const payroll = active.reduce((sum, e) => sum + Number(e.salaryMonthly || 0), 0);

  const needle = query.trim().toLowerCase();
  const visible = scoped
    .filter(TABS.find((t) => t.key === tab).match)
    .filter((e) => [e.name, e.id, e.designation, e.email].some((v) => String(v || '').toLowerCase().includes(needle)));

  const people = [...staff, ...onboardingRecords];
  const isFiltered = department !== ALL || city !== ALL;

  const showInTable = (nextTab) => {
    setTab(nextTab);
    setQuery('');
    tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const kpis = [
    { label: 'Total employees', value: scoped.length, meta: `${exitedCount} exited`, icon: Users, tone: 'blue', onClick: () => showInTable('all') },
    { label: 'Active employees', value: active.length, meta: 'Includes people on notice', icon: UserCheck, tone: 'green', onClick: () => showInTable('active') },
    { label: 'On leave', value: onLeave.length, meta: `of ${active.length} active`, icon: CalendarOff, tone: 'purple', onClick: () => showInTable('leave') },
    { label: 'On notice', value: onNotice.length, meta: 'Resignation in progress', icon: LogOut, tone: 'amber', onClick: () => showInTable('notice') },
    { label: 'Joining', value: joining.length, meta: 'Onboarding not finished', icon: UserPlus, tone: 'sky', onClick: () => onNavigate('onboarding') },
    { label: 'Monthly salaries', value: formatRupees(payroll), meta: 'Active employees', icon: Wallet, tone: 'blue', onClick: () => onNavigate('payroll') },
  ];

  return (
    <>
      <div className="cwd-filters">
        <label>
          Department
          <select value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value={ALL}>All departments</option>
            {uniqueSorted(people.map((p) => p.department)).map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label>
          City
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            <option value={ALL}>All cities</option>
            {uniqueSorted(people.map((p) => p.city)).map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {isFiltered && (
          <button type="button" className="card-link" onClick={() => { setDepartment(ALL); setCity(ALL); }}>
            Clear filters
          </button>
        )}
      </div>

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
          <h4 className="cwd-subhead">By employment type</h4>
          <HeadcountBars rows={active} field="employmentType" />
        </div>
        <div className="hrms-card">
          <div className="card-head">
            <h3>Attendance status</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('attendance', 'view-all')}>View All</button>
          </div>
          <AttendanceSplit rows={active} />
          <p className="cwd-note">Status saved on each employee record. Punch in and out does not update it yet.</p>
        </div>
      </section>

      <section className="hrms-card" ref={tableRef} aria-label="Employee list">
        <div className="card-head">
          <h3>Employees</h3>
          <button type="button" className="card-link" onClick={() => onNavigate('employees')}>Open directory</button>
        </div>
        <div className="dir-toolbar cwd-table-tools">
          <div className="tab-pills">
            {TABS.map((t) => (
              <button key={t.key} type="button" className={tab === t.key ? 'active' : ''} aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>
                {t.label} ({scoped.filter(t.match).length})
              </button>
            ))}
          </div>
          <div className="dir-search">
            <Search size={15} className="muted" />
            <input
              type="search"
              aria-label="Search employees"
              placeholder="Search name, ID, email or role"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="table-scroll-wrap">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Emp ID</th>
                <th>Name &amp; Email</th>
                <th>Designation</th>
                <th>Department</th>
                <th>City</th>
                <th>Type</th>
                <th>Attendance</th>
                <th>Employment</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((emp) => (
                <tr key={emp.id}>
                  <td><strong>{emp.id}</strong></td>
                  <td>
                    <strong>{emp.name}</strong>
                    <div className="kpi-meta">{emp.email}</div>
                  </td>
                  <td>{emp.designation}</td>
                  <td>{emp.department}</td>
                  <td>{emp.city}</td>
                  <td>{emp.employmentType}</td>
                  <td>
                    {emp.employment === 'exited' ? '—' : (
                      <span className={`status-badge ${attendanceMeta(emp.status).badge}`}>{emp.status}</span>
                    )}
                  </td>
                  <td>
                    <span className={EMPLOYMENT_LABELS[emp.employment].className}>{EMPLOYMENT_LABELS[emp.employment].label}</span>
                    {emp.employment !== 'active' && <div className="kpi-meta">Last day {emp.lastWorkingDay}</div>}
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr><td colSpan="8"><div className="admin-empty-box">No employees match.</div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
