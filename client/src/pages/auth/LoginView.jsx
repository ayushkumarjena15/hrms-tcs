import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  ShieldCheck,
  Database,
  CheckCircle2,
  Lock,
  Mail,
  UserRound,
  Building2,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import { HrmsBadgeIcon } from '../../components/layout/BrandAssets';
import { COMPANY } from '../../data/mockHrmsData';

const DEMO_ACCOUNTS = [
  {
    label: 'Employee Login',
    badge: 'EMP1001',
    identifier: 'ayush.jena@company.com',
    password: 'password123',
    role: 'Employee Self-Service',
  },
  {
    label: 'HR Admin Login',
    badge: 'ADMIN',
    identifier: 'admin@company.com',
    password: 'admin123',
    role: 'Admin & Approvals',
  },
];

export default function LoginView({ dbStatus, onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [loginForm, setLoginForm] = useState({
    identifier: 'ayush.jena@company.com',
    password: 'password123',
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

  const handleQuickFill = (acc) => {
    setMode('login');
    setErrorMsg('');
    setLoginForm({
      identifier: acc.identifier,
      password: acc.password,
    });
  };

  return (
    <div className="auth-page-shell">
      <div className="auth-split-card">
        {/* Brand Panel */}
        <div className="auth-brand-panel">
          <div>
            <div className="auth-brand-header">
              <div className="brand-logo-wrap">
                <HrmsBadgeIcon variant="dark" size={42} />
              </div>
              <div>
                <div className="auth-company-name">{COMPANY.name}</div>
                <div className="auth-portal-tag">HRMS Enterprise Portal</div>
              </div>
            </div>

            <h1 className="auth-hero-title">Workforce operations, unified in one place.</h1>
            <p className="auth-hero-sub">{COMPANY.tagline} · {COMPANY.shift}</p>

            <ul className="auth-feature-list">
              <li>
                <CheckCircle2 size={16} />
                <span>Attendance check-in, calendar & Single / Multiple / Interval regularization</span>
              </li>
              <li>
                <CheckCircle2 size={16} />
                <span>Leave workflows, payslips, tax declarations & reimbursements</span>
              </li>
              <li>
                <CheckCircle2 size={16} />
                <span>Employee profiles, organization hierarchy chart & company policies</span>
              </li>
            </ul>
          </div>

          <div className="auth-db-footer">
            <Database size={14} />
            <span>
              {dbStatus?.connected
                ? `Connected: ${dbStatus.provider} (${dbStatus.host})`
                : 'Local browser persistence fallback active'}
            </span>
          </div>
        </div>

        {/* Form Panel */}
        <div className="auth-form-panel">
          <div className="auth-form-top">
            <h2>{mode === 'login' ? 'Sign in to your account' : 'Create Employee Account'}</h2>
            <p>
              {mode === 'login'
                ? 'Access your employee workspace or HR admin controls.'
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
              <LogIn size={14} /> Sign In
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
              <UserPlus size={14} /> Create Account
            </button>
          </div>

          {errorMsg && (
            <div className="auth-error-banner" role="alert">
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
                      placeholder="e.g., ayush.jena@company.com or EMP1001"
                      value={loginForm.identifier}
                      onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                      required
                      autoComplete="username"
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
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </label>

                <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
                  <LogIn size={16} />
                  <span>{submitting ? 'Signing in...' : 'Sign In to HRMS'}</span>
                </button>
              </form>

              <div className="auth-demo-box">
                <div className="auth-demo-title">
                  <ShieldCheck size={14} /> Quick Demo Accounts (Click to Fill)
                </div>
                <div className="auth-demo-grid">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.badge}
                      type="button"
                      className={`auth-demo-pill ${
                        loginForm.identifier.toLowerCase() === acc.identifier ? 'active' : ''
                      }`}
                      onClick={() => handleQuickFill(acc)}
                    >
                      <div className="auth-demo-top">
                        <strong>{acc.label}</strong>
                        <span className="pill-blue-soft">{acc.badge}</span>
                      </div>
                      <div className="auth-demo-creds">
                        <span>{acc.identifier}</span>
                        <code>{acc.password}</code>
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
                      <option>HR & Ops</option>
                      <option>Finance & Admin</option>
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
