import React from 'react';
import {
  LayoutDashboard,
  Clock,
  CalendarRange,
  Wallet,
  Receipt,
  ClipboardList,
  UserCheck,
  LogOut,
  ShieldCheck,
  Headphones,
  LifeBuoy,
  Users,
  Settings,
  Crown,
  Database,
} from 'lucide-react';
import { isAdminRole, ROLE_META } from '../../data/roles';
import { COMPANY } from '../../data/company';
import { HrmsBadgeIcon } from './BrandAssets';

const LEAVE_SUBS = [
  { id: 'mine', label: 'My Leave' },
  { id: 'requests', label: 'Employee Requests' },
];

export default function Sidebar({
  personaKey = 'employee',
  activeCompany,
  badges = {},
  activeMenu,
  activeSub = '',
  onSelectMenu,
  collapsed,
  mobileOpen,
  onCloseMobile,
}) {
  const company = activeCompany || COMPANY;
  const isAdmin = isAdminRole(personaKey);
  const isManager = personaKey === 'manager';
  const roleLabel = ROLE_META[personaKey]?.shortLabel || 'Employee';

  const isSuperAdmin = personaKey === 'super_admin';

  const navItems = [
    { id: 'home', label: isAdmin ? `${roleLabel} Overview` : 'Dashboard', icon: LayoutDashboard },
    ...(isManager ? [{ id: 'my-team', label: 'My Team', icon: Users }] : []),
    ...(isSuperAdmin
      ? [{ id: 'role-workspace', label: 'Role Governance', icon: Crown }]
      : []),
    { id: 'attendance', label: 'Attendance', icon: Clock, badgeKey: isSuperAdmin ? undefined : 'pendingCorrections' },
    ...(!isSuperAdmin
      ? [
          { id: 'leaves', label: 'Leave Tracker', icon: CalendarRange, badgeKey: 'pendingLeaves', subs: personaKey === 'hr_admin' ? LEAVE_SUBS : [] },
          { id: 'payroll', label: 'Payroll', icon: Wallet },
          { id: 'reimbursements', label: 'Reimbursements', icon: Receipt, badgeKey: 'pendingExpenses' },
          { id: 'requests', label: 'HR Requests', icon: ClipboardList, badgeKey: 'openTickets' },
          ...(personaKey !== 'employee' ? [{ id: 'onboarding', label: 'Onboarding', icon: UserCheck }] : []),
          { id: 'offboarding', label: 'Offboarding', icon: LogOut, badgeKey: 'pendingExits' },
          { id: 'policies', label: 'Company Policy', icon: ShieldCheck },
          { id: 'helpdesk', label: 'Help Desk', icon: Headphones },
        ]
      : []),
    { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy, badgeKey: 'supportTickets' },
    ...(isAdmin ? [{ id: 'employees', label: 'Employee Directory', icon: Users }] : []),
    ...(personaKey === 'super_admin' ? [{ id: 'database', label: 'Database', icon: Database }] : []),
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleClick = (id, sub = '') => {
    onSelectMenu(id, sub);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside
        className={`hrms-sidebar ${isAdmin ? 'admin-theme' : ''} ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
      >
        <div
          className="sidebar-brand"
          onClick={() => handleClick('home')}
          role="button"
          tabIndex={0}
        >
          <div className="brand-logo-wrap">
            <HrmsBadgeIcon variant="dark" size={collapsed ? 28 : 34} />
          </div>
          {!collapsed && (
            <div className="brand-text">
              <span className="brand-title">{company.name}</span>
              <span className="brand-subtitle">{isAdmin ? `${roleLabel} Console` : 'HRMS Portal'}</span>
            </div>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Primary HRMS Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;
            const badgeCount = (isAdmin || isManager) && item.badgeKey ? badges[item.badgeKey] || 0 : 0;

            return (
              <div key={item.id} className="nav-group">
                <button
                  type="button"
                  data-tour={item.id}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleClick(item.id)}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon size={17} strokeWidth={1.9} className="nav-icon" />
                  {!collapsed && <span className="nav-label">{item.label}</span>}
                  {!collapsed && badgeCount > 0 && <span className="nav-badge">{badgeCount}</span>}
                </button>
                {isActive && !collapsed && item.subs?.length > 0 && (
                  <div className="nav-submenu">
                    {item.subs.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={`nav-subitem ${(activeSub || item.subs[0].id) === sub.id ? 'active' : ''}`}
                        onClick={() => handleClick(item.id, sub.id)}
                      >
                        {sub.label}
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
            <div>© 2026 {company.legalName}</div>
            <div>View-Only Web · Mobile App Verified</div>
          </div>
        )}
      </aside>
    </>
  );
}
