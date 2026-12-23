import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  Database,
  CheckCircle2,
  Lock,
  Mail,
  UserRound,
  Building2,
  Briefcase,
  AlertCircle,
  Target,
  Compass,
  Sparkles,
  HeartHandshake,
  KeyRound,
} from 'lucide-react';
import { DEMO_LOGIN_ACCOUNTS } from '../../data/demoAccounts';
import { COMPANY } from '../../data/mockHrmsData';

export default function LoginView({ dbStatus, onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [loginForm, setLoginForm] = useState({
    identifier: '',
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
    if (registerForm.password !== registerForm.confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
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

  const handleDemoSignOn = async (acc) => {
    setMode('login');
    setErrorMsg('');
    setLoginForm({ identifier: acc.email, password: acc.password });
    setSubmitting(true);
    try {
      await onLogin({ identifier: acc.email, password: acc.password });
    } catch (err) {
      setErrorMsg(err.message || 'Demo sign on failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page-shell">
      <div className="auth-split-card auth-split-elevated">
        {/* Left Side: Company Logo, Name, Mission, Values, Purpose, Vision */}
        <div className="auth-brand-panel">
          <div>
            <div className="auth-brand-header auth-brand-prominent">
              <div className="brand-logo-medallion">
                <img
                  src="/trusent-logo.svg"
                  alt={`${COMPANY.name} Logo`}
                  className="brand-logo-svg-img"
                />
              </div>
              <div>
                <div className="auth-company-name auth-company-lg">{COMPANY.name}</div>
                <div className="auth-portal-tag">Enterprise Single Sign-On &amp; HRMS Portal</div>
                <div className="auth-company-loc">{COMPANY.location}</div>
              </div>
            </div>

            {/* Mission, Vision & Purpose */}
            <div className="auth-mvp-grid">
              <div className="auth-mvp-card">
                <div className="auth-mvp-head">
                  <Target size={15} /> <strong>Mission</strong>
                </div>
                <p>{COMPANY.mission}</p>
              </div>
              <div className="auth-mvp-card">
                <div className="auth-mvp-head">
                  <Compass size={15} /> <strong>Vision</strong>
                </div>
                <p>{COMPANY.vision}</p>
              </div>
              <div className="auth-mvp-card auth-mvp-wide">
                <div className="auth-mvp-head">
                  <Sparkles size={15} /> <strong>Purpose</strong>
                </div>
                <p>{COMPANY.purpose}</p>
              </div>
            </div>

            {/* Organizational Values */}
            <div className="auth-values-title">
              <HeartHandshake size={15} /> Core Values
            </div>
            <div className="auth-values-grid">
              {COMPANY.values.map((val) => (
                <div key={val.title} className="auth-value-chip">
                  <CheckCircle2 size={14} />
                  <div>
                    <strong>{val.title}</strong>
                    <span>{val.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="auth-db-footer">
            <Database size={14} />
            <span>
              {dbStatus?.connected
                ? `Connected: ${dbStatus.provider} (${dbStatus.host})`
                : 'View-Only Web Protection · Dual SQLite & PostgreSQL Ready'}
            </span>
          </div>
        </div>

        {/* Right Side: Sign In (Only Email and Password) & Create Account */}
        <div className="auth-form-panel" style={{ justifyContent: 'center' }}>
          <div className="auth-form-top">
            <h2>{mode === 'login' ? 'Sign In' : 'Create Employee Account'}</h2>
            <p>
              {mode === 'login'
                ? 'Enter your work email and password to access Trusent HRMS.'
                : 'Register a new employee profile synced with the HRMS database.'}
            </p>
          </div>

          <div className="tab-pills auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
            >
              <LogIn size={15} />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'active' : ''}
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
            >
              <UserPlus size={15} />
              <span>Create Account</span>
            </button>
          </div>

          {errorMsg && (
            <div className="auth-error-banner">
              <AlertCircle size={15} />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'login' ? (
            <>
              <form className="auth-form" onSubmit={handleLoginSubmit}>
                <label>
                  Email
                  <div className="auth-input-wrap">
                    <Mail size={15} className="auth-input-icon" />
                    <input
                      type="email"
                      placeholder="Enter your work email"
                      value={loginForm.identifier}
                      onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                      required
                    />
                  </div>
                </label>

                <label>
                  Password
                  <div className="auth-input-wrap">
                    <Lock size={15} className="auth-input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      required
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </label>

                <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
                  <LogIn size={16} />
                  <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
                </button>
              </form>

              <div className="auth-demo-box">
                <div className="auth-demo-title">
                  <KeyRound size={13} />
                  <span>Demo Sign On</span>
                  <span className="pill-blue-soft" style={{ marginLeft: 'auto', textTransform: 'none' }}>
                    One-Click Access
                  </span>
                </div>
                <div className="auth-demo-grid">
                  {DEMO_LOGIN_ACCOUNTS.map((acc) => {
                    const isActive = loginForm.identifier.toLowerCase() === acc.email;
                    return (
                      <button
                        key={acc.email}
                        type="button"
                        disabled={submitting}
                        className={`auth-demo-pill ${isActive ? 'active' : ''}`}
                        onClick={() => handleDemoSignOn(acc)}
                      >
                        <div className="auth-demo-top">
                          <strong>{acc.label}</strong>
                          <span className="pill-blue-soft">{acc.badge}</span>
                        </div>
                        <div className="auth-demo-creds">
                          <span title={acc.email}>{acc.email}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <form className="auth-form" onSubmit={handleRegisterSubmit}>
              <label>
                Full Name
                <div className="auth-input-wrap">
                  <UserRound size={15} className="auth-input-icon" />
                  <input
                    type="text"
                    placeholder="e.g., Priya Sharma"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    required
                  />
                </div>
              </label>

              <label>
                Work Email
                <div className="auth-input-wrap">
                  <Mail size={15} className="auth-input-icon" />
                  <input
                    type="email"
                    placeholder="e.g., priya.sharma@company.com"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    required
                  />
                </div>
              </label>

              <div className="two-col-mini">
                <label>
                  Department
                  <div className="auth-input-wrap">
                    <Building2 size={15} className="auth-input-icon" />
                    <select
                      value={registerForm.department}
                      onChange={(e) => setRegisterForm({ ...registerForm, department: e.target.value })}
                    >
                      <option>Engineering</option>
                      <option>Design</option>
                      <option>Quality Assurance</option>
                      <option>HR &amp; Ops</option>
                      <option>Finance</option>
                    </select>
                  </div>
                </label>

                <label>
                  Designation
                  <div className="auth-input-wrap">
                    <Briefcase size={15} className="auth-input-icon" />
                    <input
                      type="text"
                      placeholder="e.g., Product Designer"
                      value={registerForm.designation}
                      onChange={(e) => setRegisterForm({ ...registerForm, designation: e.target.value })}
                      required
                    />
                  </div>
                </label>
              </div>

              <div className="two-col-mini">
                <label>
                  Password (min 6 chars)
                  <div className="auth-input-wrap">
                    <Lock size={15} className="auth-input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      minLength={6}
                      placeholder="Create password"
                      value={registerForm.password}
                      onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                      required
                    />
                  </div>
                </label>

                <label>
                  Confirm Password
                  <div className="auth-input-wrap">
                    <Lock size={15} className="auth-input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      minLength={6}
                      placeholder="Repeat password"
                      value={registerForm.confirmPassword}
                      onChange={(e) =>
                        setRegisterForm({ ...registerForm, confirmPassword: e.target.value })
                      }
                      required
                    />
                  </div>
                </label>
              </div>

              <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
                <UserPlus size={16} />
                <span>{submitting ? 'Creating account...' : 'Create Account & Sign In'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
