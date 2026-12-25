import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { DEMO_MODE } from '../../config';
import { ALLOWED_ROLE_KEYS, DEMO_USERS, ROLE_META } from '../../data/demoAccounts';
import { COMPANY } from '../../data/mockHrmsData';
import LoginScene, { LoginBackdrop } from './LoginScene';
import PasswordChecklist, { isPasswordReady } from './PasswordChecklist';
import PasswordInput from './PasswordInput';

export default function LoginView({ onLogin, onDemoLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [loginForm, setLoginForm] = useState({
    employeeCode: '',
    password: '',
  });

  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    department: 'Engineering',
    designation: 'Software Engineer',
    password: '',
    confirmPassword: '',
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

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onRegister({
        name: registerForm.name,
        email: registerForm.email,
        department: registerForm.department,
        designation: registerForm.designation,
        password: registerForm.password,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Account creation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignOn = async (role) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onDemoLogin(role);
    } catch (err) {
      setErrorMsg(err.message || 'Demo sign on failed');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
  };

  const setRegisterField = (field) => (e) => setRegisterForm({ ...registerForm, [field]: e.target.value });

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
            <p>{mode === 'login' ? COMPANY.name : 'Create your employee account'}</p>
          </div>

          {errorMsg && (
            <div className="auth-error-banner" role="alert">
              <AlertCircle size={15} />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'login' ? (
            <>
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

              {DEMO_MODE && (
                <>
                  <div className="lgn-demo">
                    <span>Demo login</span>
                    <div>
                      {ALLOWED_ROLE_KEYS.map((role) => (
                        <button
                          key={role}
                          type="button"
                          title={DEMO_USERS[role].name}
                          disabled={submitting}
                          onClick={() => handleDemoSignOn(role)}
                        >
                          {ROLE_META[role].shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="lgn-help">
                    New employee?{' '}
                    <button type="button" onClick={() => switchMode('register')}>Create account</button>
                  </p>
                </>
              )}
              <p className="lgn-help">Forgot your employee code or password? Contact HR.</p>
            </>
          ) : (
            <>
              <form className="auth-form" data-untracked onSubmit={handleRegisterSubmit}>
                <label>
                  Full name
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="e.g., Priya Sharma"
                    value={registerForm.name}
                    onChange={setRegisterField('name')}
                    required
                  />
                </label>

                <label>
                  Work email
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="e.g., priya.sharma@company.com"
                    value={registerForm.email}
                    onChange={setRegisterField('email')}
                    required
                  />
                </label>

                <div className="two-col-mini">
                  <label>
                    Department
                    <select value={registerForm.department} onChange={setRegisterField('department')}>
                      <option>Engineering</option>
                      <option>Design</option>
                      <option>Quality Assurance</option>
                      <option>HR &amp; Ops</option>
                      <option>Finance</option>
                    </select>
                  </label>

                  <label>
                    Designation
                    <input
                      type="text"
                      value={registerForm.designation}
                      onChange={setRegisterField('designation')}
                      required
                    />
                  </label>
                </div>

                <div className="two-col-mini">
                  <label>
                    Password
                    <PasswordInput
                      autoComplete="new-password"
                      placeholder="New password"
                      value={registerForm.password}
                      onChange={setRegisterField('password')}
                    />
                  </label>

                  <label>
                    Confirm password
                    <PasswordInput
                      autoComplete="new-password"
                      placeholder="Repeat password"
                      value={registerForm.confirmPassword}
                      onChange={setRegisterField('confirmPassword')}
                    />
                  </label>
                </div>

                <PasswordChecklist password={registerForm.password} confirmPassword={registerForm.confirmPassword} />

                <button
                  type="submit"
                  className="lgn-submit"
                  disabled={submitting || !isPasswordReady({ password: registerForm.password, confirmPassword: registerForm.confirmPassword })}
                >
                  {submitting ? 'Creating account...' : 'Create account'}
                </button>
              </form>

              <p className="lgn-help">
                Already registered?{' '}
                <button type="button" onClick={() => switchMode('login')}>Back to login</button>
              </p>
            </>
          )}
        </div>
        <p className="lgn-copyright">© {new Date().getFullYear()} {COMPANY.name}</p>
      </main>
    </div>
  );
}
