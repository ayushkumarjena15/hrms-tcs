import React, { useState } from 'react';
import {
  LayoutDashboard,
  Clock,
  CalendarDays,
  Wallet,
  Receipt,
  Send,
  UserCheck,
  LogOut as ExitIcon,
  ShieldCheck,
  HelpCircle,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  Crown,
} from 'lucide-react';
import { isAdminRole } from '../../data/demoAccounts';
import { BrandLogo } from './BrandAssets';

export default function Sidebar({
  personaKey = 'employee',
  activeMenu,
  onSelectMenu,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const isAdmin = isAdminRole(personaKey);
  const isManager = personaKey === 'manager';

  const navItems = [
    { id: 'home', label: 'Home', icon: LayoutDashboard },
    ...(isAdmin || isManager
      ? [{ id: 'role-workspace', label: 'Role Governance', icon: Crown }]
      : []),
    { id: 'attendance', label: 'Attendance', icon: Clock },
    { id: 'leaves', label: 'Leave Tracker', icon: CalendarDays },
    { id: 'payroll', label: 'Payroll', icon: Wallet },
    { id: 'reimbursements', label: 'Reimbursements', icon: Receipt },
    { id: 'requests', label: 'HR Requests', icon: Send },
    { id: 'onboarding', label: 'Onboarding', icon: UserCheck },
    { id: 'offboarding', label: 'Offboarding', icon: ExitIcon },
    { id: 'policies', label: 'Company Policies', icon: ShieldCheck },
    { id: 'helpdesk', label: 'Help Desk', icon: HelpCircle },
    ...(isAdmin ? [{ id: 'employees', label: 'Employees', icon: Users }] : []),
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNav = (id) => {
    onSelectMenu(id, '');
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside className={`hrms-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-top">
          <div className="sidebar-logo-wrap">
            <BrandLogo size={collapsed ? 'sm' : 'md'} />
            {!collapsed && (
              <div className="sidebar-brand-text">
                <strong>Trusent</strong>
                <span>Consulting Pvt Ltd</span>
              </div>
            )}
          </div>
          <button
            type="button"
            className="collapse-btn"
            onClick={onToggleCollapse}
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-link ${active ? 'active' : ''}`}
                onClick={() => handleNav(item.id)}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={18} />
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="sidebar-foot-pill">
            <span>View-Only Web Security</span>
            <small>Mobile App Verified Sync</small>
          </div>
        )}
      </aside>
    </>
  );
}
