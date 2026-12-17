import React, { useState } from 'react';
import {
  Lock,
  Mail,
  UserPlus,
  LogIn,
  Eye,
  EyeOff,
  CheckCircle2,
  Building2,
  Target,
  Compass,
  HeartHandshake,
  ShieldCheck,
  KeyRound,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '../../components/layout/BrandAssets';
import { DEMO_LOGIN_ACCOUNTS, SSO_PROVIDERS } from '../../data/demoAccounts';
import { COMPANY } from '../../data/mockHrmsData';

export default function LoginView({ onLogin, onSsoLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [identifier, setIdentifier] = useState('ayush.jena@company.com');
  const [password, setPassword] = useState('password123');
  const [ssoEmail, setSsoEmail] = useState('ayush.jena@company.com');
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [designation, setDesignation] = useState('Software Engineer');
  const [department, setDepartment] = useState('Engineering');
  const [regPassword, setRegPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin({ identifier, password });
      } else {
        await onRegister({
          name,
          email: regEmail,
          employeeId,
          designation,
          department,
          password: regPassword,
        });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSsoTrigger = async (provider) => {
    setError('');
    setSubmitting(true);
    try {
      await onSsoLogin({
        provider: provider.shortName,
        email: ssoEmail || provider.domainHint,
      });
    } catch (err) {
      setError(err.message || 'Corporate SSO sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFillDemo = (acc) => {
    setMode('login');
    setIdentifier(acc.email);
    setSsoEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="auth-shell">
      <div className="auth-hero-panel">
        <div className="auth-brand-row">
          <BrandLogo size="lg" />
          <div>
            <h1>{COMPANY.name}</h1>
            <p>
              <Building2 size={14} style={{ verticalAlign: '-2px' }} /> {COMPANY.location}
            </p>
          </div>
        </div>

        <div className="auth-hero-copy">
          <span className="auth-pill">Enterprise Single Sign-On &amp; Role-Governed HRMS</span>
          <h2>One unified workplace platform built around trust, clarity, and people care.</h2>
        </div>

        <div className="auth-mvp-grid">
          <div className="auth-mvp-card">
            <div className="auth-mvp-head">
              <Target size={16} /> <strong>Our Mission</strong>
            </div>
            <p>{COMPANY.mission}</p>
          </div>
          <div className="auth-mvp-card">
            <div className="auth-mvp-head">
              <Compass size={16} /> <strong>Our Vision</strong>
            </div>
            <p>{COMPANY.vision}</p>
          </div>
          <div className="auth-mvp-card auth-mvp-wide">
            <div className="auth-mvp-head">
              <Sparkles size={16} /> <strong>Our Purpose</strong>
            </div>
            <p>{COMPANY.purpose}</p>
          </div>
        </div>

        <div className="auth-values-section">
          <div className="auth-values-title">
            <HeartHandshake size={15} /> Core Organizational Values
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

        <div className="auth-db-badge">
          <ShieldCheck size={16} />
          <span>View-Only Web Protection · SAML / OIDC SSO Ready · Dual SQLite &amp; PostgreSQL Persistence</span>
        </div>
      </div>

      <div className="auth-card-wrap">
        <div className="auth-card">
          <div className="sso-section">
            <div className="sso-head">
              <KeyRound size={15} />
              <strong>Single Sign-On (Corporate SSO)</strong>
            </div>
            <div className="sso-email-row">
              <input
                type="email"
                placeholder="Corporate SSO Email (e.g. ayush.jena@company.com)"
                value={ssoEmail}
                onChange={(e) => setSsoEmail(e.target.value)}
              />
            </div>
            <div className="sso-btn-grid">
              {SSO_PROVIDERS.map((prov) => (
                <button
                  key={prov.id}
                  type="button"
                  className="sso-provider-btn"
                  disabled={submitting}
                  onClick={() => handleSsoTrigger(prov)}
                >
                  <span className="sso-dot" style={{ background: prov.color }} />
                  <span>{prov.shortName}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="auth-divider">
            <span>or sign in with Portal Credentials</span>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              <LogIn size={15} /> Sign In
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              <UserPlus size={15} /> Create Account
            </button>
          </div>

          {error && <div className="auth-error-banner">{error}</div>}

          {mode === 'login' ? (
            <form onSubmit={handleSubmit} className="auth-form">
              <label>
                Work Email or Employee ID
                <div className="auth-input-wrap">
                  <Mail size={16} />
                  <input
                    type="text"
                    placeholder="ayush.jena@company.com or EMP1001"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
              </label>

              <label>
                Password
                <div className="auth-input-wrap">
                  <Lock size={16} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
                {submitting ? 'Signing In...' : 'Sign In to Trusent HRMS'}
              </button>

              <div className="auth-demo-box">
                <span>Quick Role Demo Fill (6 Enterprise Roles · Password Login or SSO):</span>
                <div className="auth-demo-btns">
                  {DEMO_LOGIN_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      className="btn-outline btn-xs"
                      onClick={() => handleFillDemo(acc)}
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              <label>
                Full Name
                <input
                  type="text"
                  placeholder="e.g., Priya Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>

              <div className="auth-2col">
                <label>
                  Work Email
                  <input
                    type="email"
                    placeholder="priya@company.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Employee ID
                  <input
                    type="text"
                    placeholder="EMP1008"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                  />
                </label>
              </div>

              <div className="auth-2col">
                <label>
                  Designation
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Department
                  <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                    <option>Engineering</option>
                    <option>Design</option>
                    <option>Quality Assurance</option>
                    <option>HR &amp; Ops</option>
                    <option>Finance</option>
                  </select>
                </label>
              </div>

              <label>
                Password (min 6 characters)
                <input
                  type="password"
                  placeholder="Create a secure password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </label>

              <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
                {submitting ? 'Creating Account...' : 'Create Employee Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
