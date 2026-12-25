export const ROLE_META = {
  super_admin: {
    key: 'super_admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    description: 'Multi-company governance, company switching, RBAC user roles, and DB oversight',
    badgeClass: 'pill-purple',
  },
  hr_admin: {
    key: 'hr_admin',
    label: 'HR Admin',
    shortLabel: 'HR Admin',
    description: 'Leave rules, holidays, attendance config, onboarding, IT/HR tickets, policies & L2 exits',
    badgeClass: 'pill-green-soft',
  },
  manager: {
    key: 'manager',
    label: 'Reporting Manager',
    shortLabel: 'Manager',
    description: 'Team Accept/Reject approvals for leaves, claims, regularizations & L1 exits',
    badgeClass: 'pill-sky',
  },
  employee: {
    key: 'employee',
    label: 'Employee (ESS)',
    shortLabel: 'Employee',
    description: 'Self-service attendance, mobile Digital ID, leaves, payroll & exit',
    badgeClass: 'pill-slate',
  },
};

export const ALLOWED_ROLE_KEYS = ['employee', 'manager', 'hr_admin', 'super_admin'];
export const ADMIN_ROLE_KEYS = ['super_admin', 'hr_admin'];
export const APPROVER_ROLE_KEYS = ['super_admin', 'hr_admin', 'manager'];

export function sanitizeRole(role) {
  if (ALLOWED_ROLE_KEYS.includes(role)) return role;
  if (role === 'admin' || role === 'ops_admin') return 'hr_admin';
  return 'employee';
}

export function isAdminRole(role) {
  return ADMIN_ROLE_KEYS.includes(role);
}

export function isApproverRole(role) {
  return APPROVER_ROLE_KEYS.includes(role);
}

/** Views a role may open: its own and the ones below it. */
export function getAllowedRoles(role) {
  return ALLOWED_ROLE_KEYS.slice(0, ALLOWED_ROLE_KEYS.indexOf(sanitizeRole(role)) + 1);
}

/** Display details for the signed-in person. */
export function getPersona(user) {
  const words = (user.name || 'Employee').trim().split(/\s+/);
  return {
    avatarText: words.slice(0, 2).map((w) => w[0].toUpperCase()).join(''),
    avatarBg: '#dbeafe',
    avatarHair: '#1e293b',
    avatarSkin: '#e8b48b',
    avatarShirt: '#1e40af',
    workLocation: 'Not entered',
    dateOfJoining: 'Not entered',
    emergencyNumber: 'Not entered',
    bloodGroup: 'Not entered',
    bank: {},
    ...user,
    id: user.employeeId,
    firstName: words[0],
  };
}
