import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck2,
  CalendarRange,
  FileText,
  Wallet,
  TrendingUp,
  Receipt,
  ClipboardList,
  ShieldCheck,
  Headphones,
  BarChart3,
  Settings,
  UserRound,
  Users,
  Megaphone,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { HrmsBadgeIcon } from './BrandAssets';
import { COMPANY } from '../../data/mockHrmsData';

const EMPLOYEE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck2 },
  { id: 'leave', label: 'Leave Tracker', icon: CalendarRange },
  { id: 'payslips', label: 'Payslips', icon: FileText },
  { id: 'tax', label: 'Tax & Investments', icon: TrendingUp },
  { id: 'reimbursements', label: 'Reimbursements', icon: Receipt },
  {
    id: 'hr-requests',
    label: 'HR Requests',
    icon: ClipboardList,
    children: [
      { id: 'hr-requests', label: 'All HR Requests' },
      { id: 'hr-submissions', label: 'My Submissions' },
    ],
  },
  { id: 'policy', label: 'Company Policy', icon: ShieldCheck },
  { id: 'helpdesk', label: 'Helpdesk', icon: Headphones },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ADMIN_NAV_ITEMS = [
  { id: 'dashboard', label: 'Admin Overview', icon: LayoutDashboard },
  { id: 'admin-employees', label: 'Employee Directory', icon: Users },
  { id: 'admin-attendance', label: 'Attendance Monitor', icon: CalendarCheck2 },
  { id: 'leave', label: 'Leave Approvals', icon: CalendarRange, badgeKey: 'pendingLeaves' },
  { id: 'payroll', label: 'Payroll Run', icon: Wallet },
  { id: 'hr-requests', label: 'HR Requests Queue', icon: ClipboardList, badgeKey: 'openTickets' },
  { id: 'reimbursements', label: 'Expense Approvals', icon: Receipt, badgeKey: 'pendingExpenses' },
  { id: 'policy', label: 'Policies & Notices', icon: Megaphone },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'personal-profile', label: 'My Admin Profile', icon: UserRound },
  { id: 'settings', label: 'System Settings', icon: Settings },
];

export default function Sidebar({
  personaKey,
  badges = {},
  activePage,
  onNavigate,
  collapsed,
  mobileOpen,
  onCloseMobile,
}) {
  const [expanded, setExpanded] = useState({ attendance: false });
  const isAdmin = personaKey === 'admin';
  const navItems = isAdmin ? ADMIN_NAV_ITEMS : EMPLOYEE_NAV_ITEMS;

  const toggleGroup = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleClick = (item) => {
    if (item.children && !collapsed) {
      toggleGroup(item.id);
    } else {
      onNavigate(item.id);
      onCloseMobile();
    }
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside
        className={`hrms-sidebar ${isAdmin ? 'admin-theme' : ''} ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
      >
        <div className="sidebar-brand" onClick={() => onNavigate('dashboard')} role="button" tabIndex={0}>
          <div className="brand-logo-wrap">
            <HrmsBadgeIcon variant="dark" size={collapsed ? 28 : 34} />
          </div>
          {!collapsed && (
            <div className="brand-text">
              <span className="brand-title">{COMPANY.name}</span>
              <span className="brand-subtitle">{isAdmin ? 'Admin Console' : 'HRMS Portal'}</span>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className={`sidebar-mode-pill ${isAdmin ? 'admin' : 'employee'}`}>
            <span>{isAdmin ? 'ADMIN MODE' : 'EMPLOYEE SELF-SERVICE'}</span>
          </div>
        )}

        <nav className="sidebar-nav" aria-label="Primary HRMS Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isChildActive = item.children?.some((c) => c.id === activePage);
            const isActive =
              activePage === item.id ||
              isChildActive ||
              (item.id === 'attendance' && (activePage === 'punch' || activePage.startsWith('attendance')));
            const isOpen = !!expanded[item.id];
            const badgeCount = item.badgeKey ? badges[item.badgeKey] || 0 : 0;

            return (
              <div key={item.id} className="nav-group">
                <button
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleClick(item)}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon size={17} strokeWidth={1.9} className="nav-icon" />
                  {!collapsed && <span className="nav-label">{item.label}</span>}
                  {!collapsed && badgeCount > 0 && <span className="nav-badge">{badgeCount}</span>}
                  {!collapsed && item.children && (
                    <span className="nav-caret">
                      {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </span>
                  )}
                </button>

                {!collapsed && item.children && isOpen && (
                  <div className="nav-submenu">
                    {item.children.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={`nav-subitem ${activePage === sub.id ? 'active' : ''}`}
                        onClick={() => {
                          onNavigate(sub.id);
                          onCloseMobile();
                        }}
                      >
                        <span className="sub-dot" />
                        <span>{sub.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="sidebar-footer">
            <div>© 2026 {COMPANY.legalName}</div>
            <div>All rights reserved.</div>
          </div>
        )}
      </aside>
    </>
  );
}
