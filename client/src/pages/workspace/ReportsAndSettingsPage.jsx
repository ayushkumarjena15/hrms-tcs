import React, { useEffect, useState } from 'react';
import { Database, RefreshCw } from 'lucide-react';
import PasswordChecklist, { isPasswordReady } from '../auth/PasswordChecklist';
import PasswordInput from '../auth/PasswordInput';

export function ReportsAndSettingsView({
  mode,
  dbStatus,
  onRefreshDb,
  onResetDb,
  notificationPrefs,
  onSaveNotificationPrefs,
  authUser,
  onChangePassword,
  onLogout,
  onShowToast,
}) {
  const [prefs, setPrefs] = useState(
    notificationPrefs || { leaveAlerts: true, punchReminder: true, payslipAlerts: true }
  );
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const passwords = {
    password: pwForm.newPassword,
    confirmPassword: pwForm.confirmPassword,
    currentPassword: pwForm.currentPassword,
  };

  useEffect(() => {
    if (notificationPrefs) {
      setPrefs(notificationPrefs);
    }
  }, [notificationPrefs]);

  if (mode === 'settings' || mode === 'settings-api') {
    const isConnected = Boolean(dbStatus?.connected);
    const counts = dbStatus?.counts || {};

    return (
      <div className="module-page">
        <div className="module-header">
          <div>
            <h2>Workspace Settings & Database</h2>
            <p>Live database status (built-in local SQLite or PostgreSQL) and preferences.</p>
          </div>
          {onRefreshDb && (
            <button type="button" className="btn-outline" onClick={onRefreshDb}>
              <RefreshCw size={14} /> Test / Sync DB
            </button>
          )}
        </div>
        <div className="two-col-grid">
          <div className="hrms-card">
            <div className="card-head">
              <h3>
                <Database size={16} /> Database Persistence Engine
              </h3>
              <span className={isConnected ? 'pill-green' : 'pill-amber'}>
                {isConnected
                  ? `Connected · ${dbStatus.provider || 'SQLite'}`
                  : 'Offline · Browser Fallback'}
              </span>
            </div>

            {isConnected ? (
              <>
                <p className="muted" style={{ lineHeight: 1.6 }}>
                  Live SQL persistence active at <strong>{dbStatus.host}</strong> ({dbStatus.version}). All HR actions save directly to backend database tables.
                </p>
                <div className="kv-grid" style={{ marginTop: 12 }}>
                  <div><span>Employees</span><strong>{counts.employees ?? 0}</strong></div>
                  <div><span>Leave Requests</span><strong>{counts.leave_requests ?? 0}</strong></div>
                  <div><span>Regularizations</span><strong>{counts.regularizations ?? 0}</strong></div>
                  <div><span>Policies & Notices</span><strong>{(counts.policies ?? 0) + (counts.announcements ?? 0)}</strong></div>
                </div>
                {onResetDb && (
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    style={{ marginTop: 14 }}
                    onClick={onResetDb}
                  >
                    Reset & Reseed Demo Data
                  </button>
                )}
              </>
            ) : (
              <>
                <p className="muted" style={{ lineHeight: 1.6 }}>
                  {dbStatus?.error
                    ? `Database connection error: ${dbStatus.error}`
                    : 'Start the Express API server (`npm run dev` from the root folder) to enable live SQLite / PostgreSQL persistence:'}
                </p>
                <ul className="api-list">
                  <li><code>Default</code> Run <code>npm.cmd run dev</code> — uses built-in SQLite (<code>server/data/hrms.db</code>) with zero setup</li>
                  <li><code>Optional PG</code> Set <code>DATABASE_URL=postgresql://...</code> in <code>server/.env</code> to use PostgreSQL</li>
                </ul>
              </>
            )}

            <ul className="api-list" style={{ marginTop: 12 }}>
              <li><code>GET /api/bootstrap</code> — Load employees, profiles, leaves, policies & attendance</li>
              <li><code>POST /api/attendance/punch</code> & <code>regularizations</code> — Attendance logs</li>
              <li><code>POST / PATCH /api/leaves</code> — Transactional leave & balance updates</li>
              <li><code>CRUD /api/policies</code> — Policies, PDFs & acknowledgements</li>
            </ul>
          </div>
          <div className="hrms-card" data-unsaved="Notification Preferences">
            <div className="card-head"><h3>Notification Preferences</h3></div>
            <div className="pref-list">
              <label className="pref-row">
                <span>Email alerts for leave approvals</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs.leaveAlerts)}
                  onChange={(e) => setPrefs((p) => ({ ...p, leaveAlerts: e.target.checked }))}
                />
              </label>
              <label className="pref-row">
                <span>Daily punch-in reminder (10:05 AM)</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs.punchReminder)}
                  onChange={(e) => setPrefs((p) => ({ ...p, punchReminder: e.target.checked }))}
                />
              </label>
              <label className="pref-row">
                <span>Payslip release notifications</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs.payslipAlerts)}
                  onChange={(e) => setPrefs((p) => ({ ...p, payslipAlerts: e.target.checked }))}
                />
              </label>
            </div>
            <button
              type="button"
              className="btn-primary"
              data-save
              style={{ marginTop: 14 }}
              onClick={() => {
                if (onSaveNotificationPrefs) {
                  onSaveNotificationPrefs(prefs);
                } else {
                  onShowToast('Workspace preferences saved');
                }
              }}
            >
              Save Preferences
            </button>
          </div>
        </div>

        {authUser && (
          <div className="hrms-card" style={{ marginTop: 16 }}>
            <div className="card-head">
              <div>
                <h3>Account & Password Security</h3>
                <p className="muted-sm">
                  Signed in as <strong>{authUser.email}</strong> ({authUser.employeeId} · {authUser.role})
                </p>
              </div>
              {onLogout && (
                <button type="button" className="btn-outline btn-sm" onClick={onLogout}>
                  Sign Out
                </button>
              )}
            </div>
            {onChangePassword && (
              <form
                className="modal-form settings-pw-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setPwBusy(true);
                  try {
                    await onChangePassword(pwForm.currentPassword, pwForm.newPassword);
                    setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  } catch (err) {
                    onShowToast(err.message, 'info');
                  } finally {
                    setPwBusy(false);
                  }
                }}
              >
                <div className="three-col-grid">
                  <label>
                    Current Password
                    <PasswordInput
                      value={pwForm.currentPassword}
                      onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    />
                  </label>
                  <label>
                    New Password
                    <PasswordInput
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    />
                  </label>
                  <label>
                    Confirm New Password
                    <PasswordInput
                      value={pwForm.confirmPassword}
                      onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                    />
                  </label>
                </div>
                <PasswordChecklist {...passwords} />
                <div>
                  <button
                    type="submit"
                    className="btn-primary btn-sm-pad"
                    disabled={pwBusy || !isPasswordReady(passwords)}
                  >
                    {pwBusy ? 'Updating Password...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Reports & Analytics</h2>
          <p>Monthly attendance rate, leave utilization, and payroll overview.</p>
        </div>
      </div>
      <div className="three-col-grid">
        <div className="hrms-card">
          <span className="kpi-label">Attendance Consistency</span>
          <div className="big-stat txt-green">94.6%</div>
          <p className="muted">18 on-time · 2 late check-ins in October</p>
        </div>
        <div className="hrms-card">
          <span className="kpi-label">Average Daily Hours</span>
          <div className="big-stat txt-blue">9h 08m</div>
          <p className="muted">Above 8h 00m General Shift target</p>
        </div>
        <div className="hrms-card">
          <span className="kpi-label">Annual Leave Utilization</span>
          <div className="big-stat">33.8%</div>
          <p className="muted">12.5 of 37.0 standard leave days used</p>
        </div>
      </div>
    </div>
  );
}
