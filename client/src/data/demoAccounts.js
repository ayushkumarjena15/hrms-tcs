import { DEMO_MODE } from '../config';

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

export const DEMO_USERS = {
  employee: {
    id: 'usr-1',
    empCode: 'EMP1001',
    employeeId: 'EMP1001',
    firstName: 'Ayush',
    name: 'Ayush Kumar Jena',
    designation: 'Software Engineer',
    department: 'Engineering',
    role: 'employee',
    roleMode: 'Employee Mode',
    email: 'ayush.jena@company.com',
    workLocation: 'Gurugram Office · Tower B',
    validTill: 'Dec 2028',
    dateOfJoining: '2025-06-13',
    avatarText: 'AK',
    avatarUrl: '/ayush-avatar.jpg?v=2',
    avatarCutoutUrl: '/ayush-avatar-waving.png?v=2',
    avatarBodyUrl: '/ayush-waving-body.png?v=2',
    avatarHandUrl: '/ayush-waving-hand.png?v=2',
    avatarCuffUrl: '/ayush-waving-cuff.png?v=2',
    avatarBg: '#ede9fe',
    avatarHair: '#1e293b',
    avatarSkin: '#eab78e',
    avatarShirt: '#1d4ed8',
    emergencyNumber: '+91 97762 76836',
    bloodGroup: 'O+',
    bank: { accountNumber: '916010016933078' },
  },
  manager: {
    id: 'usr-4',
    empCode: 'EMP1006',
    employeeId: 'EMP1006',
    firstName: 'Arvind',
    name: 'Arvind Mohanty',
    designation: 'Engineering Manager',
    department: 'Engineering',
    role: 'manager',
    roleMode: 'Manager Mode',
    email: 'arvind.m@company.com',
    workLocation: 'Gurugram Office · Tower B',
    validTill: 'Dec 2028',
    dateOfJoining: '2025-06-13',
    gender: 'Male',
    avatarText: 'AM',
    avatarBg: '#dbeafe',
    avatarHair: '#1e293b',
    avatarSkin: '#e8b48b',
    avatarShirt: '#1e40af',
    emergencyNumber: '+91 98100 22334',
    bloodGroup: 'A+',
    bank: { accountNumber: '916010088441122' },
  },
  hr_admin: {
    id: 'usr-5',
    empCode: 'HRADMIN',
    employeeId: 'HRADMIN',
    firstName: 'Neha',
    name: 'Neha Tiwari',
    designation: 'HR Administrator',
    department: 'HR & Ops',
    role: 'hr_admin',
    roleMode: 'HR Admin Mode',
    email: 'hr@company.com',
    workLocation: 'Gurugram HQ',
    validTill: 'Dec 2028',
    dateOfJoining: '2023-01-04',
    gender: 'Female',
    avatarText: 'NT',
    avatarBg: '#fce7f3',
    avatarHair: '#1e1b4b',
    avatarSkin: '#f1c29b',
    avatarShirt: '#be185d',
    emergencyNumber: '+91 98111 45678',
    bloodGroup: 'B+',
    bank: { accountNumber: '916010077220011' },
  },
  super_admin: {
    id: 'usr-7',
    empCode: 'SUPERADMIN',
    employeeId: 'SUPERADMIN',
    firstName: 'Vikramaditya',
    name: 'Vikramaditya Mehta',
    designation: 'Super Administrator (Group Director)',
    department: 'Executive Governance',
    role: 'super_admin',
    roleMode: 'Super Admin',
    email: 'superadmin@company.com',
    workLocation: 'Gurugram Corporate HQ',
    validTill: 'Dec 2030',
    dateOfJoining: '2020-01-01',
    gender: 'Male',
    avatarText: 'SA',
    avatarBg: '#e0e7ff',
    avatarHair: '#334155',
    avatarSkin: '#eac096',
    avatarShirt: '#312e81',
    emergencyNumber: '+91 99100 00001',
    bloodGroup: 'AB+',
    bank: { accountNumber: '916010099001122' },
  },
};

/** Views a role may open: its own and the ones below it. */
export function getAllowedRoles(role) {
  return ALLOWED_ROLE_KEYS.slice(0, ALLOWED_ROLE_KEYS.indexOf(sanitizeRole(role)) + 1);
}

/** Display details for the signed-in person. Sample details are used only for the demo accounts. */
export function getPersona(user) {
  const sample = DEMO_MODE && Object.values(DEMO_USERS).find((u) => u.employeeId === user.employeeId);
  const words = (user.name || 'Employee').trim().split(/\s+/);
  return {
    avatarText: words.slice(0, 2).map((w) => w[0].toUpperCase()).join(''),
    avatarBg: '#dbeafe',
    avatarHair: '#1e293b',
    avatarSkin: '#e8b48b',
    avatarShirt: '#1e40af',
    workLocation: 'Not entered',
    validTill: 'Not entered',
    dateOfJoining: 'Not entered',
    emergencyNumber: 'Not entered',
    bloodGroup: 'Not entered',
    bank: {},
    ...sample,
    ...user,
    id: user.employeeId,
    firstName: words[0],
  };
}
