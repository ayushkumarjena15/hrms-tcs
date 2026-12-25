import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { COMPANY } from '../../data/company';
import LoginScene, { LoginBackdrop } from './LoginScene';
import PasswordInput from './PasswordInput';

export default function LoginView({ onLogin }) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [loginForm, setLoginForm] = useState({
    employeeCode: '',
    password: '',
  });

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onLogin(loginForm);
    } catch (err) {
      setErrorMsg(err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="lgn-page">
      <LoginBackdrop />
      <div className="lgn-floor" />
      <LoginScene />

      <main className="lgn-side">
        <div className="lgn-card">
          <div className="lgn-brand">
            <img src="/trusent-logo.svg" alt="" />
            <h1><span>HRMS</span> PORTAL</h1>
            <p>{COMPANY.name}</p>
          </div>

          {errorMsg && (
            <div className="auth-error-banner" role="alert">
              <AlertCircle size={15} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form className="auth-form" data-untracked onSubmit={handleLoginSubmit}>
            <label>
              Employee code
              <input
                type="text"
                autoComplete="username"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="e.g., EMP1001"
                value={loginForm.employeeCode}
                onChange={(e) => setLoginForm({ ...loginForm, employeeCode: e.target.value })}
                required
              />
            </label>

            <label>
              Password
              <PasswordInput
                autoComplete="current-password"
                placeholder="Enter your password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              />
            </label>

            <button type="submit" className="lgn-submit" disabled={submitting}>
              {submitting ? 'Logging in...' : 'Login'}
            </button>
          </form>
          <p className="lgn-help">Forgot your employee code or password? Contact HR.</p>
        </div>
        <p className="lgn-copyright">© {new Date().getFullYear()} {COMPANY.name}</p>
      </main>
    </div>
  );
}
