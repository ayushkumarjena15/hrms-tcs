import React from 'react';
import { Users, UserCheck, UserPlus, Megaphone, Shield, ShieldCheck, ArrowUpRight, Crown, Building2 } from 'lucide-react';
import { ROLE_META } from '../../data/roles';
import { COMPANY } from '../../data/company';
import OrgAttendanceVisual from './OrgAttendanceVisual';

/** Dashboard of the Super Admin. Everybody else has DashboardView. */
export default function AdminDashboardView({
  persona,
  activeCompany,
  companies = [],
  canSwitchCompany = false,
  onSwitchCompany,
  isSwitchingCompany = false,
  employees = [],
  announcements = [],
  onOpenModal,
  onNavigate,
}) {
  const company = activeCompany || COMPANY;
  const presentCount = employees.filter((e) => e.status === 'Present' || e.status === 'Late').length;
  const firstName = persona.firstName || (persona.name || 'Admin').split(' ')[0];

  return (
    <div className="dashboard-container">
      <div className="admin-banner">
        <div className="admin-banner-left">
          <span className="admin-shield-badge">
            <Shield size={15} /> {ROLE_META.super_admin.label} Control Center
          </span>
          <h1 className="dash-greeting">Welcome, {firstName}</h1>
          <p className="dash-subtitle">
            Managing {company.name} · Multi-company governance ({companies.length} companies)
          </p>
        </div>
        <div className="dash-header-actions">
          <button type="button" className="btn-primary" onClick={() => onNavigate('employees')}>
            <Users size={15} /> Employee Directory
          </button>
          <button type="button" className="btn-outline" onClick={() => onNavigate('role-workspace')}>
            <Crown size={15} /> Role Governance
          </button>
          <button type="button" className="btn-outline" onClick={() => onOpenModal('postAnnouncement')}>
            <Megaphone size={15} /> Upload Notice
          </button>
          <button type="button" className="btn-outline" onClick={() => onOpenModal('addEmployee')}>
            <UserPlus size={15} /> Add Employee
          </button>
        </div>
      </div>

      {canSwitchCompany && companies.length > 0 && (
        <div className="admin-company-bar" aria-label="Super Admin Company Switcher">
          <div className="admin-company-bar-label">
            <Building2 size={15} className="txt-blue" />
            <span>Switch Company ({companies.length}):</span>
          </div>
          <div className="admin-company-pills">
            {companies.map((cmp) => (
              <button
                key={cmp.id}
                type="button"
                disabled={isSwitchingCompany}
                className={`company-chip-btn ${company.id === cmp.id ? 'active' : ''}`}
                onClick={() => onSwitchCompany?.(cmp.id)}
              >
                <strong>{cmp.shortName || cmp.name}</strong>
                {typeof cmp.employeeCount === 'number' && (
                  <span className="company-chip-count">{cmp.employeeCount} staff</span>
                )}
              </button>
            ))}
          </div>
          <button type="button" className="card-link" onClick={() => onNavigate('role-workspace')}>
            Manage Companies
          </button>
        </div>
      )}

      <section className="kpi-grid" aria-label="Organization Metrics">
        <div className="kpi-card kpi-indigo" onClick={() => onNavigate('role-workspace')} role="button" tabIndex={0}>
          <div className="kpi-icon-box indigo"><Building2 size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Managed Companies</span>
            <strong className="kpi-value">{companies.length || 1}</strong>
            <span className="kpi-meta">Active: {company.shortName || company.name}</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-blue" onClick={() => onNavigate('employees')} role="button" tabIndex={0}>
          <div className="kpi-icon-box blue"><Users size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Total Staff</span>
            <strong className="kpi-value">{employees.length}</strong>
            <span className="kpi-meta">{presentCount} checked in today</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-green" onClick={() => onNavigate('attendance', 'view-all')} role="button" tabIndex={0}>
          <div className="kpi-icon-box green"><UserCheck size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Attendance Today</span>
            <strong className="kpi-value">{employees.length ? Math.round((presentCount / employees.length) * 100) : 0}%</strong>
            <span className="kpi-meta">{presentCount} checked in · {employees.length - presentCount} away</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>

        <div className="kpi-card kpi-purple" onClick={() => onNavigate('org-chart')} role="button" tabIndex={0}>
          <div className="kpi-icon-box purple"><ShieldCheck size={18} /></div>
          <div className="kpi-content">
            <span className="kpi-label">Departments</span>
            <strong className="kpi-value">{new Set(employees.map((e) => e.department).filter(Boolean)).size}</strong>
            <span className="kpi-meta">{announcements.length} active notices</span>
          </div>
          <ArrowUpRight size={15} className="kpi-arrow" />
        </div>
      </section>

      <section className="two-col-grid">
        <div className="hrms-card">
          <div className="card-head">
            <h3>Workforce Attendance Breakdown</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('attendance', 'view-all')}>
              View All
            </button>
          </div>
          <OrgAttendanceVisual employees={employees} />
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>Company Workforce Summary</h3>
            <button type="button" className="card-link" onClick={() => onNavigate('employees')}>
              Directory
            </button>
          </div>
          <div className="approval-queue">
            {companies.map((cmp) => (
              <div key={cmp.id} className="approval-item compact">
                <div className="approval-info">
                  <strong>{cmp.name} ({cmp.code})</strong>
                  <span>{cmp.location || 'India'} · {cmp.employeeCount ?? (company.id === cmp.id ? employees.length : 0)} Staff</span>
                </div>
                {cmp.id === company.id ? (
                  <span className="pill-green">Active</span>
                ) : (
                  <button type="button" className="btn-xs btn-outline" onClick={() => onSwitchCompany?.(cmp.id)}>
                    Switch
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
