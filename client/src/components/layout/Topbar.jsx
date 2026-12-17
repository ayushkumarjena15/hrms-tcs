import React, { useState } from 'react';
import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  Network,
  Search,
  Settings,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { ROLE_META } from '../../data/demoAccounts';
import { EmployeeAvatar } from './BrandAssets';

const BREADCRUMB_MAP = {
  home: 'Dashboard',
  'role-workspace': 'Role Governance Center',
  'org-chart': 'Organization Chart',
  attendance: 'Attendance & Full Calendar',
  leaves: 'Leave Tracker & Holidays',
  payroll: 'Unified Payroll Suite',
  reimbursements: 'Reimbursements & Travel Claims',
  requests: 'HR, Grievance & IT Requests',
  onboarding: 'Onboarding Workflow',
  offboarding: 'Offboarding & Exit Clearance',
  policies: 'Company Policies',
  helpdesk: 'Help Desk AI & FAQs',
  employees: 'Employee Directory',
  'digital-id': 'Digital ID & Mobile App',
  celebrations: 'Celebrations',
  profile: 'My Profile',
  settings: 'Portal Settings',
};

export default function Topbar({
  persona,
  personaKey,
  activeMenu,
  notifications = [],
  onMarkAllRead,
  onSwitchPersona,
  onOpenSearch,
  onNavigate,
  onToggleMobileMenu,
  onLogout,
}) {
  const [showNotif, setShowNotif] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const roleMeta = ROLE_META[personaKey] || ROLE_META.employee;

  return (
    <header className="hrms-topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleMobileMenu}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div className="breadcrumbs">
          <button type="button" onClick={() => onNavigate('home')}>
            Home
          </button>
          <ChevronRight size={14} />
          <span>{BREADCRUMB_MAP[activeMenu] || 'Workspace'}</span>
        </div>
      </div>

      <div className="topbar-right">
        <button type="button" className="topbar-search-btn" onClick={onOpenSearch}>
          <Search size={15} />
          <span>Search policies, people, leaves...</span>
        </button>

        {/* Org Chart button beside Role Switcher */}
        <button
          type="button"
          className={`topbar-org-btn ${activeMenu === 'org-chart' ? 'active' : ''}`}
          onClick={() => onNavigate('org-chart')}
          title="View Organization Hierarchy Chart"
        >
          <Network size={15} />
          <span>Org Chart</span>
        </button>

        {/* Multi-Role Persona Switcher (6 Enterprise Roles) */}
        <div className="persona-select-wrap" title={roleMeta.description}>
          <UserCheck size={14} className="txt-blue" />
          <select
            aria-label="Active Role View"
            value={personaKey}
            onChange={(e) => onSwitchPersona(e.target.value)}
            className="persona-select"
          >
            <option value="employee">Employee (ESS)</option>
            <option value="manager">Manager (Accept/Reject)</option>
            <option value="hr_admin">HR Admin</option>
            <option value="ops_admin">Operations Admin</option>
            <option value="admin">Company Admin</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>

        {/* Notifications */}
        <div className="popover-wrap">
          <button
            type="button"
            className="icon-btn notif-btn"
            onClick={() => {
              setShowNotif((v) => !v);
              setShowUserMenu(false);
            }}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>

          {showNotif && (
            <div className="topbar-popover notif-popover">
              <div className="popover-head">
                <strong>Notifications ({unreadCount} unread)</strong>
                <button type="button" className="card-link" onClick={onMarkAllRead}>
                  Mark all read
                </button>
              </div>
              <div className="notif-list">
                {notifications.map((n) => (
                  <div key={n.id} className={`notif-item ${n.unread ? 'unread' : ''}`}>
                    <div>{n.title}</div>
                    <small>{n.time}</small>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Avatar Menu */}
        <div className="popover-wrap">
          <button
            type="button"
            className="topbar-avatar-btn"
            onClick={() => {
              setShowUserMenu((v) => !v);
              setShowNotif(false);
            }}
          >
            <EmployeeAvatar persona={persona} size={34} />
            <div className="topbar-user-meta">
              <strong>{persona.name}</strong>
              <small>{roleMeta.shortLabel}</small>
            </div>
          </button>

          {showUserMenu && (
            <div className="topbar-popover user-popover">
              <div className="user-popover-header">
                <strong>{persona.name}</strong>
                <span>{persona.email}</span>
                <span className={roleMeta.badgeClass} style={{ marginTop: 4 }}>
                  {roleMeta.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  onNavigate('digital-id');
                }}
              >
                <Smartphone size={14} /> Digital ID &amp; Mobile App
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  onNavigate('profile');
                }}
              >
                <UserCheck size={14} /> My Profile &amp; Bank Details
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  onNavigate('settings');
                }}
              >
                <Settings size={14} /> Portal Settings
              </button>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  setShowUserMenu(false);
                  onLogout();
                }}
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
