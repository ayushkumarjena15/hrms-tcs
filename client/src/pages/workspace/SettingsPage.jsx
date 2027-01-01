import React, { useEffect, useState } from 'react';
import PasswordChecklist, { isPasswordReady } from '../auth/PasswordChecklist';
import PasswordInput from '../auth/PasswordInput';
import CompanyProfileForm from '../admin/CompanyProfileForm';

export function SettingsView({
  activeCompany,
  onUpdateCompany,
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
  const [showPasswords, setShowPasswords] = useState(false);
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

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Settings</h2>
          <p>{onUpdateCompany ? 'Your company, your notifications and your password.' : 'Your notifications and your password.'}</p>
        </div>
      </div>
      {onUpdateCompany && activeCompany && (
        <CompanyProfileForm company={activeCompany} onUpdateCompany={onUpdateCompany} />
      )}
      <div>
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
                  setShowPasswords(false);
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
                    shown={showPasswords}
                    onShownChange={setShowPasswords}
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  />
                </label>
                <label>
                  New Password
                  <PasswordInput
                    shown={showPasswords}
                    onShownChange={setShowPasswords}
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  />
                </label>
                <label>
                  Confirm New Password
                  <PasswordInput
                    shown={showPasswords}
                    onShownChange={setShowPasswords}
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
