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
} from 'lucide-react';
import { EmployeeAvatar } from './BrandAssets';

export default function Topbar({
  persona,
  personaKey,
  authUser,
  activePage,
  onSwitchPersona,
  onToggleSidebar,
  onOpenSearch,
  notifications,
  onMarkAllRead,
  onNavigate,
  onOpenHelp,
  onLogout,
}) {
  const canSwitchRole = authUser?.role === 'admin';
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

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
          <span className="search-placeholder">Search for employees, documents, requests...</span>
          <kbd className="kbd-shortcut">Ctrl + K</kbd>
        </button>
      </div>

      <div className="topbar-right">
        {/* Org Chart Option beside Role Switcher */}
        <button
          type="button"
          className={`org-chart-nav-btn ${activePage === 'org-chart' ? 'active' : ''} ${
            personaKey === 'admin' ? 'admin-ctx' : ''
          }`}
          onClick={() => onNavigate(activePage === 'org-chart' ? 'dashboard' : 'org-chart')}
          title="View Organization Hierarchy Chart"
        >
          <Network size={14} />
          <span>Org Chart</span>
        </button>

        {/* Role Switcher (Admin accounts) or Active Role Badge */}
        {canSwitchRole ? (
          <div className="role-toggle-pill" role="group" aria-label="Switch Role View">
            <button
              type="button"
              className={`role-seg-btn ${personaKey === 'employee' ? 'active' : ''}`}
              onClick={() => personaKey !== 'employee' && onSwitchPersona('employee')}
            >
              Employee
            </button>
            <button
              type="button"
              className={`role-seg-btn ${personaKey === 'admin' ? 'active admin' : ''}`}
              onClick={() => personaKey !== 'admin' && onSwitchPersona('admin')}
            >
              Admin
            </button>
          </div>
        ) : (
          <span className="role-badge-static">Employee</span>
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

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenHelp}
          aria-label="Help & Shortcuts"
          title="Help & Shortcuts"
        >
          <HelpCircle size={18} />
        </button>

        <div className="topbar-divider" />

        {/* Profile & Role Switcher */}
        <div className="dropdown-wrap" ref={profileRef}>
          <button
            type="button"
            className="profile-chip"
            onClick={() => setProfileOpen((v) => !v)}
          >
            <EmployeeAvatar persona={persona} size={34} />
            <div className="profile-chip-meta">
              <span className="profile-chip-name">{persona.name}</span>
              <span className="profile-chip-role">{persona.roleMode}</span>
            </div>
            <ChevronDown size={15} className="profile-caret" />
          </button>

          {profileOpen && (
            <div className="dropdown-panel profile-panel">
              <div className="profile-panel-head">
                <div className="pp-name">{persona.name}</div>
                <div className="pp-sub">{persona.id} · {persona.designation}</div>
              </div>
              <button
                type="button"
                className="dropdown-action"
                onClick={() => {
                  onNavigate('personal-profile');
                  setProfileOpen(false);
                }}
              >
                <UserCheck size={15} /> My Profile & Personal Info
              </button>
              <button
                type="button"
                className="dropdown-action"
                onClick={() => {
                  onNavigate('digital-id');
                  setProfileOpen(false);
                }}
              >
                <Shield size={15} /> View Digital ID Card
              </button>
              {canSwitchRole && (
                <>
                  <div className="dropdown-divider" />
                  <div className="dropdown-section-label">Switch Workspace Role</div>
                  <button
                    type="button"
                    className={`dropdown-action ${personaKey === 'employee' ? 'selected' : ''}`}
                    onClick={() => {
                      onSwitchPersona('employee');
                      setProfileOpen(false);
                    }}
                  >
                    {persona.name} (Employee)
                  </button>
                  <button
                    type="button"
                    className={`dropdown-action ${personaKey === 'admin' ? 'selected' : ''}`}
                    onClick={() => {
                      onSwitchPersona('admin');
                      setProfileOpen(false);
                    }}
                  >
                    {persona.name} (Admin)
                  </button>
                </>
              )}
              {onLogout && (
                <>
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
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

