import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  Bell,
  Settings,
  HelpCircle,
  ChevronDown,
  CheckCheck,
  UserCheck,
  Shield,
  Network,
  LogOut,
  Crown,
  Building2,
} from 'lucide-react';
import { isAdminRole, ROLE_META } from '../../data/demoAccounts';
import { EmployeeAvatar } from './BrandAssets';

export default function Topbar({
  persona,
  personaKey,
  activeMenu,
  allowedRoles,
  companies = [],
  activeCompany,
  activeCompanyId,
  canSwitchCompany = false,
  onSwitchCompany,
  isSwitchingCompany = false,
  onSwitchPersona,
  onToggleSidebar,
  onOpenSearch,
  notifications = [],
  onMarkAllRead,
  onNavigate,
  onOpenHelp,
  onLogout,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const roleMeta = ROLE_META[personaKey] || ROLE_META.employee;
  const isAdmin = isAdminRole(personaKey);

  useEffect(() => {
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="hrms-topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation sidebar"
          title="Toggle Sidebar"
        >
          <Menu size={19} />
        </button>

        <button type="button" className="global-search-trigger" onClick={onOpenSearch}>
          <Search size={15} className="search-icon" />
          <span className="search-placeholder">Search employees, policies, leaves, requests...</span>
          <kbd className="kbd-shortcut">Ctrl + K</kbd>
        </button>
      </div>

      <div className="topbar-right">
        {/* Multi-Company Switcher (Super Admin only) / Single-Company Scope Pill */}
        {canSwitchCompany && companies.length > 0 ? (
          <div className="role-toggle-pill company-switcher-pill" role="group" aria-label="Switch Company">
            <Building2 size={13} className="txt-blue" style={{ marginLeft: 6 }} />
            <select
              aria-label="Active Company Workspace"
              className="role-pill-select company-pill-select"
              value={activeCompanyId || companies[0]?.id || ''}
              disabled={isSwitchingCompany}
              onChange={(e) => onSwitchCompany?.(e.target.value)}
            >
              {companies.map((cmp) => (
                <option key={cmp.id} value={cmp.id}>
                  {cmp.shortName || cmp.name} ({cmp.code})
                </option>
              ))}
            </select>
          </div>
        ) : activeCompany?.name ? (
          <div className="single-company-pill" title={`Single-company workspace: ${activeCompany.name}`}>
            <Building2 size={13} />
            <span>{activeCompany.shortName || activeCompany.name}</span>
          </div>
        ) : null}

        {/* Org Chart Option beside Role Switcher */}
        <button
          type="button"
          className={`org-chart-nav-btn ${activeMenu === 'org-chart' ? 'active' : ''} ${
            isAdmin ? 'admin-ctx' : ''
          }`}
          onClick={() => onNavigate(activeMenu === 'org-chart' ? 'home' : 'org-chart')}
          title="View Organization Hierarchy Chart"
        >
          <Network size={14} />
          <span>Org Chart</span>
        </button>

        {/* Role view: a person can open their own role and the ones below it. In demo mode this opens the demo account of any role. */}
        {allowedRoles.length > 1 && (
        <div className="role-toggle-pill role-dropdown-pill" role="group" aria-label="Switch Role View">
          <Crown size={13} className={isAdmin ? 'txt-amber' : 'txt-blue'} style={{ marginLeft: 6 }} />
          <select
            aria-label="Active Role Workspace"
            className="role-pill-select"
            value={personaKey}
            onChange={(e) => onSwitchPersona(e.target.value)}
          >
            {allowedRoles.map((role) => (
              <option key={role} value={role}>{ROLE_META[role].label}</option>
            ))}
          </select>
        </div>
        )}

        {/* Notifications */}
        <div className="dropdown-wrap" ref={notifRef}>
          <button
            type="button"
            className="icon-btn badge-btn"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>

          {notifOpen && (
            <div className="dropdown-panel notif-panel">
              <div className="dropdown-header">
                <span>Notifications ({unreadCount} unread)</span>
                {unreadCount > 0 && (
                  <button type="button" className="link-btn-sm" onClick={onMarkAllRead}>
                    <CheckCheck size={13} /> Mark all read
                  </button>
                )}
              </div>
              <div className="notif-list">
                {notifications.map((n) => (
                  <div key={n.id} className={`notif-item ${n.unread ? 'unread' : ''}`}>
                    <span className="notif-dot" />
                    <div>
                      <div className="notif-title">{n.title}</div>
                      <div className="notif-time">{n.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={() => onNavigate('settings')}
          aria-label="Settings"
          title="Settings"
        >
          <Settings size={18} />
        </button>

        {personaKey !== 'super_admin' && (
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenHelp}
            aria-label="Help Desk"
            title="Help Desk AI & FAQs"
          >
            <HelpCircle size={18} />
          </button>
        )}

        <div className="topbar-divider" />

        {/* Profile & Quick Actions */}
        <div className="dropdown-wrap" ref={profileRef}>
          <button
            type="button"
            className="profile-chip"
            onClick={() => setProfileOpen((v) => !v)}
          >
            <EmployeeAvatar persona={persona} size={34} />
            <div className="profile-chip-meta">
              <span className="profile-chip-name">{persona.name}</span>
              <span className="profile-chip-role">{roleMeta.label}</span>
            </div>
            <ChevronDown size={15} className="profile-caret" />
          </button>

          {profileOpen && (
            <div className="dropdown-panel profile-panel">
              <div className="profile-panel-head">
                <div className="pp-name">{persona.name}</div>
                <div className="pp-sub">{persona.employeeId || persona.id} · {persona.designation}</div>
              </div>
              <button
                type="button"
                className="dropdown-action"
                onClick={() => {
                  onNavigate('profile');
                  setProfileOpen(false);
                }}
              >
                <UserCheck size={15} /> My Profile &amp; Bank Details
              </button>
              <button
                type="button"
                className="dropdown-action"
                onClick={() => {
                  onNavigate('digital-id');
                  setProfileOpen(false);
                }}
              >
                <Shield size={15} /> View Digital ID &amp; Mobile QR
              </button>
              {canSwitchCompany && companies.length > 1 && (
                <>
                  <div className="dropdown-divider" />
                  <div className="dropdown-section-label">Switch Company ({companies.length})</div>
                  {companies.map((cmp) => (
                    <button
                      key={cmp.id}
                      type="button"
                      className={`dropdown-action ${activeCompanyId === cmp.id ? 'selected' : ''}`}
                      onClick={() => {
                        onSwitchCompany?.(cmp.id);
                        setProfileOpen(false);
                      }}
                    >
                      <Building2 size={14} /> {cmp.shortName || cmp.name}
                    </button>
                  ))}
                </>
              )}
              {allowedRoles.length > 1 && (
                <>
              <div className="dropdown-divider" />
              <div className="dropdown-section-label">Quick Switch Role</div>
              {allowedRoles.map((role) => ROLE_META[role]).map((rm) => (
                <button
                  key={rm.key}
                  type="button"
                  className={`dropdown-action ${personaKey === rm.key ? 'selected' : ''}`}
                  onClick={() => {
                    onSwitchPersona(rm.key);
                    setProfileOpen(false);
                  }}
                >
                  {rm.label}
                </button>
              ))}
                </>
              )}
              <div className="dropdown-divider" />
              <button
                type="button"
                className="dropdown-action logout-action"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
              >
                <LogOut size={15} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
