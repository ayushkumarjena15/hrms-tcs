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
import { HrmsBadgeIcon } from '../../components/layout/BrandAssets';
import { DEMO_LOGIN_ACCOUNTS, SSO_PROVIDERS } from '../../data/demoAccounts';
import { COMPANY } from '../../data/mockHrmsData';

export default function LoginView({ dbStatus, onLogin, onSsoLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [loginForm, setLoginForm] = useState({
    identifier: 'ayush.jena@company.com',
    password: 'password123',
  });

  const [ssoEmail, setSsoEmail] = useState('ayush.jena@company.com');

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

  const handleSsoClick = async (prov) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onSsoLogin({
        provider: prov.shortName,
        email: ssoEmail || prov.domainHint,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Corporate SSO failed');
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

  const handleQuickFill = (acc) => {
    setMode('login');
    setErrorMsg('');
    setLoginForm({ identifier: acc.email, password: acc.password });
    setSsoEmail(acc.email);
  };

  return (
    <div className="auth-page-shell">
      <div className="auth-split-card auth-split-elevated">
        {/* Brand Panel: Logo, Company Name + Mission, Vision, Purpose, Core Values */}
        <div className="auth-brand-panel">
          <div>
            <div className="auth-brand-header">
              <div className="brand-logo-wrap">
                <HrmsBadgeIcon variant="dark" size={42} />
              </div>
              <div>
                <div className="auth-company-name">{COMPANY.name}</div>
                <div className="auth-portal-tag">Enterprise Single Sign-On &amp; HRMS Portal</div>
              </div>
            </div>

            <h1 className="auth-hero-title">People-first workforce operations, unified in one place.</h1>
            <p className="auth-hero-sub">
              {COMPANY.location} · {COMPANY.shift}
            </p>

            {/* Mission, Vision, Purpose Cards */}
            <div className="auth-mvp-grid">
              <div className="auth-mvp-card">
                <div className="auth-mvp-head">
                  <Target size={14} /> <strong>Mission</strong>
                </div>
                <p>{COMPANY.mission}</p>
              </div>
              <div className="auth-mvp-card">
                <div className="auth-mvp-head">
                  <Compass size={14} /> <strong>Vision</strong>
                </div>
                <p>{COMPANY.vision}</p>
              </div>
              <div className="auth-mvp-card auth-mvp-wide">
                <div className="auth-mvp-head">
                  <Sparkles size={14} /> <strong>Purpose</strong>
                </div>
                <p>{COMPANY.purpose}</p>
              </div>
            </div>

            {/* Values */}
            <div className="auth-values-title">
              <HeartHandshake size={14} /> Core Values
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

        {/* Form Panel: Single Sign-On + Credentials + 6 Role Demo Pills */}
        <div className="auth-form-panel">
          <div className="auth-form-top">
            <h2>{mode === 'login' ? 'Sign in to Trusent HRMS' : 'Create Employee Account'}</h2>
            <p>
              {mode === 'login'
                ? 'Authenticate with Corporate SSO or your work credentials.'
                : 'Register a new employee profile synced with the HRMS database.'}
            </p>
          </div>

          {/* Single Sign-On Box */}
          {mode === 'login' && (
            <div className="sso-section">
              <div className="sso-head">
                <KeyRound size={14} />
                <strong>Corporate Single Sign-On (SSO)</strong>
              </div>
              <input
                type="email"
                className="sso-email-input"
                placeholder="Work email for SSO (e.g. ayush.jena@company.com)"
                value={ssoEmail}
                onChange={(e) => setSsoEmail(e.target.value)}
              />
              <div className="sso-btn-grid">
                {SSO_PROVIDERS.map((prov) => (
                  <button
                    key={prov.id}
                    type="button"
                    className="sso-provider-btn"
                    disabled={submitting}
                    onClick={() => handleSsoClick(prov)}
                  >
                    <span className="sso-dot" style={{ background: prov.color }} />
                    <span>{prov.shortName}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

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
              <span>Password Sign In</span>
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
                  Work Email or Employee ID
                  <div className="auth-input-wrap">
                    <Mail size={15} className="auth-input-icon" />
                    <input
                      type="text"
                      placeholder="ayush.jena@company.com or EMP1001"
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
                  <span>{submitting ? 'Signing in...' : 'Sign In to Workspace'}</span>
                </button>
              </form>

              <div className="auth-demo-box">
                <div className="auth-demo-title">Quick Demo Role Switcher (6 Enterprise Roles)</div>
                <div className="auth-demo-grid auth-demo-3col">
                  {DEMO_LOGIN_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      className={`auth-demo-pill ${
                        loginForm.identifier.toLowerCase() === acc.email ? 'active' : ''
                      }`}
                      onClick={() => handleQuickFill(acc)}
                    >
                      <div className="auth-demo-top">
                        <strong>{acc.label}</strong>
                        <span className="pill-blue-soft">{acc.badge}</span>
                      </div>
                      <div className="auth-demo-creds">
                        <span>{acc.email}</span>
                      </div>
                    </button>
                  ))}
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
