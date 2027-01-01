import React, { useRef, useState } from 'react';
import { Pencil, Search, Trash2, UserPlus } from 'lucide-react';
import { NoManagerHint, ReportingManagerSelect } from '../../components/common/ReportingManagerSelect';
import { ROLE_META } from '../../data/roles';
import { EMPLOYMENT_LABELS, getEmployment } from '../../utils/myTeam';
import EmployeeNumbers from './EmployeeNumbers';

const TABS = [
  { key: 'all', label: 'All', match: () => true },
  { key: 'active', label: 'Active', match: (e) => e.employment !== 'exited' },
  { key: 'leave', label: 'On leave', match: (e) => e.employment !== 'exited' && e.status === 'On Leave' },
  { key: 'notice', label: 'On notice', match: (e) => e.employment === 'notice' },
  { key: 'exited', label: 'Exited', match: (e) => e.employment === 'exited' },
];

function LoginActions({ login, disabled, onIssue, onSetActive }) {
  if (disabled) {
    return <span className="muted-xs">Protected Admin</span>;
  }
  if (!login) {
    return <button type="button" className="btn-outline btn-xs" onClick={onIssue}>Create login</button>;
  }
  return (
    <div className="action-btn-group">
      <button type="button" className="btn-outline btn-xs" onClick={onIssue}>Reset pwd</button>
      <button
        type="button"
        className={`btn-xs ${login.isActive ? 'btn-reject' : 'btn-approve'}`}
        onClick={() => onSetActive(!login.isActive)}
      >
        {login.isActive ? 'Block' : 'Allow'}
      </button>
    </div>
  );
}

export function EmployeeDirectoryView({
  employees = [],
  users = [],
  onboardingRecords = [],
  offboardingRequests = [],
  onNavigate,
  personaKey = 'hr_admin',
  currentEmployeeId = '',
  activeCompany,
  onOpenAddEmployee,
  onOpenEditEmployee,
  onDeleteEmployee,
  onIssueLogin,
  onSetLoginActive,
  onUpdateUserRole,
  onSetReportingManager,
}) {
  const [query, setQuery] = useState('');
  const [dept, setDept] = useState('All');
  const [city, setCity] = useState('All');
  const [tab, setTab] = useState('all');
  const listRef = useRef(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState('');

  const isSuperAdmin = personaKey === 'super_admin';
  const depts = ['All', ...new Set(employees.map((e) => e.department).filter(Boolean))];
  const loginByEmployee = new Map(users.map((u) => [u.employeeId, u]));
  const nameOf = new Map(employees.map((e) => [e.id, e.name]));

  const cities = [...new Set(employees.map((e) => e.city).filter(Boolean))].sort();
  const inScope = (row) => (dept === 'All' || row.department === dept) && (city === 'All' || row.city === city);
  const staff = employees.filter(inScope).map((emp) => {
    // Requests arrive newest first, so this is the latest resignation.
    const exitRequest = offboardingRequests.find((r) => r.employeeId === emp.id);
    return { ...emp, employment: getEmployment(exitRequest), lastWorkingDay: exitRequest?.lastWorkingDay };
  });
  const showInList = (nextTab) => {
    setTab(nextTab);
    setQuery('');
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const filtered = staff.filter(TABS.find((t) => t.key === tab).match).filter((e) => {
    const q = query.toLowerCase();
    return (
      e.name.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q) ||
      e.designation.toLowerCase().includes(q) ||
      String(e.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Employee Directory ({employees.length})</h2>
          <p>
            Manage employees, salaries, user logins, and portal access for{' '}
            <b>{activeCompany?.name || 'your company'}</b>.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={onOpenAddEmployee}>
          <UserPlus size={15} /> Add Employee
        </button>
      </div>

      <div className="dir-toolbar">
        <div className="dir-search">
          <Search size={15} className="muted" />
          <input
            type="text"
            placeholder="Filter by name, ID, email, or designation..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="tab-pills">
          {depts.map((d) => (
            <button key={d} type="button" className={dept === d ? 'active' : ''} onClick={() => setDept(d)}>
              {d}
            </button>
          ))}
        </div>
        {cities.length > 1 && (
          <select className="city-select" aria-label="City" value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="All">All cities</option>
            {cities.map((c) => <option key={c}>{c}</option>)}
          </select>
        )}
      </div>

      {!isSuperAdmin && (
        <EmployeeNumbers
          staff={staff}
          joiningCount={onboardingRecords.filter((r) => r.status !== 'Completed' && inScope(r)).length}
          onShow={showInList}
          onNavigate={onNavigate}
        />
      )}

      <div className="hrms-card" ref={listRef}>
        {!isSuperAdmin && (
          <div className="tab-pills cwd-table-tools">
            {TABS.map((t) => (
              <button key={t.key} type="button" className={tab === t.key ? 'active' : ''} aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>
                {t.label} ({staff.filter(t.match).length})
              </button>
            ))}
          </div>
        )}
        {isSuperAdmin && employees.length > 0 && <NoManagerHint employees={employees} users={users} />}
        <div className="table-scroll-wrap">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Emp ID</th>
                <th>Name &amp; Email</th>
                <th>Designation, Dept &amp; Office</th>
                <th>Reporting Manager</th>
                <th>Salary / Mo</th>
                <th>Status</th>
                <th>Role / Access</th>
                <th>Login</th>
                <th>Manage</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="9">
                    <div className="admin-empty-box">
                      {employees.length === 0 ? 'No employees added yet.' : 'No matching employees found.'}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const login = loginByEmployee.get(emp.id);
                  const isSelf = emp.id === currentEmployeeId || (login && login.employeeId === currentEmployeeId);
                  const isProtectedAdmin =
                    !isSuperAdmin && login && (login.role === 'super_admin' || login.role === 'hr_admin');
                  const canMutateRole = Boolean(login && onUpdateUserRole && !isSelf && !isProtectedAdmin);
                  const roleChoices = isSuperAdmin
                    ? ['employee', 'manager', 'hr_admin', 'super_admin']
                    : ['employee', 'manager'];

                  return (
                    <tr key={emp.id}>
                      <td><strong>{emp.id}</strong></td>
                      <td>
                        <strong>{emp.name}</strong>
                        <div className="muted" style={{ fontSize: 11 }}>{emp.email}</div>
                      </td>
                      <td>
                        <div>{emp.designation}</div>
                        <div className="muted-xs">{emp.department}</div>
                        <div className="muted-xs">{emp.location}</div>
                      </td>
                      <td className="dir-manager">
                        {isSuperAdmin ? (
                          <ReportingManagerSelect
                            aria-label={`Reporting manager of ${emp.name}`}
                            className="city-select"
                            employee={emp}
                            employees={employees}
                            users={users}
                            value={emp.reportingManagerId}
                            onChange={(managerId) => onSetReportingManager(emp, managerId)}
                          />
                        ) : (
                          nameOf.get(emp.reportingManagerId) || <span className="muted-xs">None</span>
                        )}
                      </td>
                      <td>
                        <strong>
                          {emp.salaryMonthly ? `₹${Number(emp.salaryMonthly).toLocaleString('en-IN')}` : '—'}
                        </strong>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            { Present: 'present', Late: 'late', 'On Leave': 'holiday' }[emp.status] || 'noRecord'
                          }`}
                        >
                          {emp.status}
                        </span>
                        {emp.employment !== 'active' && (
                          <div>
                            <span className={EMPLOYMENT_LABELS[emp.employment].className}>{EMPLOYMENT_LABELS[emp.employment].label}</span>
                            <div className="muted-xs">Last day {emp.lastWorkingDay}</div>
                          </div>
                        )}
                      </td>
                      <td>
                        {login ? (
                          canMutateRole ? (
                            <select
                              aria-label={`Role for ${emp.name}`}
                              className="city-select"
                              value={login.role}
                              onChange={(e) => onUpdateUserRole(login.id, { role: e.target.value })}
                            >
                              {roleChoices.map((rk) => (
                                <option key={rk} value={rk}>
                                  {ROLE_META[rk]?.shortLabel || rk}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className={ROLE_META[login.role]?.badgeClass || 'pill-blue-soft'}>
                              {ROLE_META[login.role]?.shortLabel || login.role}
                            </span>
                          )
                        ) : (
                          <span className="muted-xs">No account</span>
                        )}
                      </td>
                      <td>
                        <LoginActions
                          login={login}
                          disabled={isSelf || isProtectedAdmin}
                          onIssue={() => onIssueLogin(emp)}
                          onSetActive={(isActive) => onSetLoginActive(emp, isActive)}
                        />
                      </td>
                      <td>
                        <div className="action-btn-group">
                          {onOpenEditEmployee && (
                            <button
                              type="button"
                              className="btn-outline btn-xs"
                              onClick={() => onOpenEditEmployee(emp)}
                              title={`Edit ${emp.name}`}
                            >
                              <Pencil size={12} /> Edit
                            </button>
                          )}
                          {onDeleteEmployee && !isSelf && !isProtectedAdmin && (
                            confirmDeleteId === emp.id ? (
                              <>
                                <button
                                  type="button"
                                  className="btn-xs btn-reject"
                                  onClick={() => {
                                    onDeleteEmployee(emp);
                                    setConfirmDeleteId('');
                                  }}
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  className="btn-outline btn-xs"
                                  onClick={() => setConfirmDeleteId('')}
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="btn-outline btn-xs btn-danger-ghost"
                                onClick={() => setConfirmDeleteId(emp.id)}
                                title={`Remove ${emp.name}`}
                              >
                                <Trash2 size={12} /> Delete
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
