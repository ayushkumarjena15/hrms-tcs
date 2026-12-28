import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import LoginScene, { LoginBackdrop } from './LoginScene';
import PasswordChecklist, { isPasswordReady } from './PasswordChecklist';
import PasswordInput from './PasswordInput';

/** First sign-in: replaces the temporary password from HR. */
export default function SetPasswordView({ user, onChangePassword, onLogout }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const passwords = {
    password: form.newPassword,
    confirmPassword: form.confirmPassword,
    currentPassword: form.currentPassword,
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onChangePassword(form);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const field = (key, label, autoComplete) => (
    <label>
      {label}
      <PasswordInput
        autoComplete={autoComplete}
        shown={showPasswords}
        onShownChange={setShowPasswords}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <div className="lgn-page">
      <LoginBackdrop />
      <div className="lgn-floor" />
      <LoginScene />
      <main className="lgn-side">
        <div className="lgn-card">
          <div className="lgn-brand">
            <img src="/trusent-logo.svg" alt="" />
            <h1>Set your password</h1>
            <p>Welcome, {user.name}. Choose your own password to continue.</p>
          </div>
          {error && (
            <div className="auth-error-banner" role="alert">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}
          <form className="auth-form" data-untracked onSubmit={handleSubmit}>
            {field('currentPassword', 'Temporary password from HR', 'current-password')}
            {field('newPassword', 'New password', 'new-password')}
            {field('confirmPassword', 'Confirm new password', 'new-password')}
            <PasswordChecklist {...passwords} />
            <button type="submit" className="lgn-submit" disabled={saving || !isPasswordReady(passwords)}>
              {saving ? 'Saving...' : 'Save and continue'}
            </button>
          </form>
          <p className="lgn-help">
            <button type="button" onClick={onLogout}>Back to login</button>
          </p>
        </div>
      </main>
    </div>
  );
}
