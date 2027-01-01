import React, { useEffect, useState } from 'react';
import { CalendarOff, Clock, RefreshCw, UserCheck, Users } from 'lucide-react';
import { EMPLOYMENT_LABELS } from '../../utils/myTeam';

const showDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

/** For a reporting manager: the employees who work under them and how each stands today. */
export default function MyTeamPage({ team, onRefresh, onNavigate }) {
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };
  // Punches of the team arrive while the manager is signed in, so the page asks for the newest ones when it opens.
  useEffect(() => {
    refresh();
  }, []);

  const current = team.filter((e) => e.employment !== 'exited');
  const count = (label) => current.filter((e) => e.now.label === label).length;
  const cards = [
    { label: 'My team', value: current.length, note: 'work under you', color: 'blue', Icon: Users },
    { label: 'Working now', value: count('Working now'), note: 'punched in', color: 'green', Icon: UserCheck },
    { label: 'On leave', value: count('On Leave'), note: 'today', color: 'purple', Icon: CalendarOff },
    { label: 'Not in yet', value: count('Not In Yet'), note: 'no punch today', color: 'amber', Icon: Clock },
  ];

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>My Team</h2>
          <p>The employees who work under you and their status today.</p>
        </div>
        <button type="button" className="btn-outline" onClick={refresh} disabled={refreshing}>
          <RefreshCw size={15} /> {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <section className="kpi-grid" aria-label="Team numbers">
        {cards.map(({ label, value, note, color, Icon }) => (
          <div key={label} className={`kpi-card kpi-${color} is-static`}>
            <div className={`kpi-icon-box ${color}`}><Icon size={18} /></div>
            <div className="kpi-content">
              <span className="kpi-label">{label}</span>
              <strong className="kpi-value">{value}</strong>
              <span className="kpi-meta">{note}</span>
            </div>
          </div>
        ))}
      </section>

      <div className="hrms-card">
        {team.length === 0 ? (
          <div className="admin-empty-box">
            Nobody works under you yet. The Super Admin or HR Admin chooses the reporting manager of each employee.
          </div>
        ) : (
          <div className="table-scroll-wrap">
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Work</th>
                  <th>Status today</th>
                  <th>Punch In</th>
                  <th>Punch Out</th>
                  <th>Employment</th>
                  <th>Joined</th>
                  <th>Waiting for you</th>
                </tr>
              </thead>
              <tbody>
                {team.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <strong>{e.name}</strong> <span className="muted-xs">{e.id}</span>
                      <div className="muted-xs">{e.email}</div>
                    </td>
                    <td>
                      <div>{e.designation}</div>
                      <div className="muted-xs">{e.department} · {e.city}</div>
                    </td>
                    <td>
                      <span className={`status-badge ${e.now.badge}`}>{e.now.label}</span>
                      {e.inTime && e.status === 'Late' && <div className="muted-xs">Came late</div>}
                    </td>
                    <td>
                      {e.inTime || '—'}
                      {e.place && <div className="muted-xs">{e.place}</div>}
                    </td>
                    <td>{e.outTime || '—'}</td>
                    <td>
                      <span className={EMPLOYMENT_LABELS[e.employment].className}>{EMPLOYMENT_LABELS[e.employment].label}</span>
                      {e.employment !== 'active' && <div className="muted-xs">Last day {showDate(e.lastWorkingDay)}</div>}
                    </td>
                    <td>{showDate(e.joiningDate)}</td>
                    <td>
                      {e.waiting.length > 0 ? (
                        <div className="action-btn-group">
                          {e.waiting.map((w) => (
                            <button key={w.menu} type="button" className="btn-outline btn-xs" onClick={() => onNavigate(w.menu)}>
                              {w.count} {w.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="muted-xs">Nothing</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
