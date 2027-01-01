import React from 'react';
import { Users, UserCheck, ShieldCheck, ArrowUpRight, Building2 } from 'lucide-react';
import { COMPANY } from '../../data/company';
import Greeting from './Greeting';
import OrgAttendanceVisual from './OrgAttendanceVisual';

/** Dashboard of the Super Admin. Everybody else has DashboardView. */
export default function AdminDashboardView({
  persona,
  activeCompany,
  companies = [],
  onSwitchCompany,
  employees = [],
  announcements = [],
  onNavigate,
}) {
  const company = activeCompany || COMPANY;
  const presentCount = employees.filter((e) => e.status === 'Present' || e.status === 'Late').length;
  const firstName = persona.firstName || (persona.name || 'Admin').split(' ')[0];

  return (
    <div className="dashboard-container">
      <div className="admin-banner">
        <div className="admin-banner-left">
          <Greeting name={firstName} withNight />
        </div>
      </div>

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
