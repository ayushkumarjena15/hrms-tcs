export const ROLE_META = {
  super_admin: {
    key: 'super_admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    description: 'Group governance, tenant configuration, RBAC user roles, L4 final sign-off, and DB oversight',
    badgeClass: 'pill-purple',
  },
  admin: {
    key: 'admin',
    label: 'Company Admin',
    shortLabel: 'Company Admin',
    description: 'Company-wide leave rules, holidays, attendance command engine, announcements & proxy leaves',
    badgeClass: 'pill-blue-soft',
  },
  ops_admin: {
    key: 'ops_admin',
    label: 'Operations Admin',
    shortLabel: 'Ops Admin',
    description: 'Facility shifts, IT/laptop requests, ID badges, asset recovery & L2 offboarding clearance',
    badgeClass: 'pill-amber',
  },
  hr_admin: {
    key: 'hr_admin',
    label: 'HR Admin',
    shortLabel: 'HR Admin',
    description: 'Employee onboarding mail & docs, statutory PF/UAN, grievances, policies & L3 exit interviews',
    badgeClass: 'pill-green-soft',
  },
  manager: {
    key: 'manager',
    label: 'Reporting Manager',
    shortLabel: 'Manager',
    description: 'Team approvals (Accept/Reject) for leave, claims, regularizations, L1 exit & team birthdays',
    badgeClass: 'pill-sky',
  },
  employee: {
    key: 'employee',
    label: 'Employee (ESS)',
    shortLabel: 'Employee',
    description: 'Self-service attendance, mobile Digital ID, leaves, unified payroll, onboarding & resignation',
    badgeClass: 'pill-slate',
  },
};

export const ADMIN_ROLE_KEYS = ['super_admin', 'admin', 'ops_admin', 'hr_admin'];
export const APPROVER_ROLE_KEYS = ['super_admin', 'admin', 'ops_admin', 'hr_admin', 'manager'];

export function isAdminRole(role) {
  return ADMIN_ROLE_KEYS.includes(role);
}

export function isApproverRole(role) {
  return APPROVER_ROLE_KEYS.includes(role);
}

export const DEMO_USERS = {
  employee: {
    id: 'usr-1',
    employeeId: 'EMP1001',
    name: 'Ayush Kumar Jena',
    designation: 'Software Engineer',
    department: 'Engineering',
    role: 'employee',
    email: 'ayush.jena@company.com',
    avatarText: 'AK',
    emergencyNumber: '+91 97762 76836',
    bloodGroup: 'O+',
  },
  manager: {
    id: 'usr-4',
    employeeId: 'EMP1006',
    name: 'Arvind Mohanty',
    designation: 'Engineering Manager',
    department: 'Engineering',
    role: 'manager',
    email: 'arvind.m@company.com',
    avatarText: 'AM',
    emergencyNumber: '+91 98100 22334',
    bloodGroup: 'A+',
  },
  hr_admin: {
    id: 'usr-5',
    employeeId: 'HRADMIN',
    name: 'Neha Tiwari',
    designation: 'HR Administrator',
    department: 'HR & Ops',
    role: 'hr_admin',
    email: 'hr@company.com',
    avatarText: 'NT',
    emergencyNumber: '+91 98111 45678',
    bloodGroup: 'B+',
  },
  ops_admin: {
    id: 'usr-6',
    employeeId: 'OPSADMIN',
    name: 'Rajesh Nair',
    designation: 'Operations Administrator',
    department: 'Operations & Facilities',
    role: 'ops_admin',
    email: 'ops@company.com',
    avatarText: 'RN',
    emergencyNumber: '+91 98222 65432',
    bloodGroup: 'O+',
  },
  admin: {
    id: 'usr-2',
    employeeId: 'ADMIN',
    name: 'Ayush Kumar Jena',
    designation: 'Company Administrator',
    department: 'Corporate Administration',
    role: 'admin',
    email: 'admin@company.com',
    avatarText: 'AD',
    emergencyNumber: '+91 97762 76836',
    bloodGroup: 'O+',
  },
  super_admin: {
    id: 'usr-7',
    employeeId: 'SUPERADMIN',
    name: 'Vikramaditya Mehta',
    designation: 'Super Administrator (Group Director)',
    department: 'Executive Governance',
    role: 'super_admin',
    email: 'superadmin@company.com',
    avatarText: 'SA',
    emergencyNumber: '+91 99100 00001',
    bloodGroup: 'AB+',
  },
};

export const DEMO_LOGIN_ACCOUNTS = [
  {
    label: 'Employee (Ayush)',
    email: 'ayush.jena@company.com',
    password: 'password123',
    role: 'employee',
  },
  {
    label: 'Manager (Arvind)',
    email: 'arvind.m@company.com',
    password: 'manager123',
    role: 'manager',
  },
  {
    label: 'HR Admin (Neha)',
    email: 'hr@company.com',
    password: 'hradmin123',
    role: 'hr_admin',
  },
  {
    label: 'Ops Admin (Rajesh)',
    email: 'ops@company.com',
    password: 'opsadmin123',
    role: 'ops_admin',
  },
  {
    label: 'Company Admin',
    email: 'admin@company.com',
    password: 'admin123',
    role: 'admin',
  },
  {
    label: 'Super Admin',
    email: 'superadmin@company.com',
    password: 'super123',
    role: 'super_admin',
  },
];

export const SSO_PROVIDERS = [
  {
    id: 'google',
    name: 'Sign in with Google Workspace',
    shortName: 'Google SSO',
    domainHint: 'ayush.jena@company.com',
    color: '#2563eb',
  },
  {
    id: 'microsoft',
    name: 'Sign in with Microsoft 365',
    shortName: 'Microsoft 365',
    domainHint: 'admin@company.com',
    color: '#0f172a',
  },
  {
    id: 'okta',
    name: 'Sign in with Okta Enterprise',
    shortName: 'Okta Corporate',
    domainHint: 'superadmin@company.com',
    color: '#4338ca',
  },
];
