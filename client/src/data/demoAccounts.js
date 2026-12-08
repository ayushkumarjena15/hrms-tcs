export const OFFLINE_DEMO_USERS = [
  {
    id: 'usr-1',
    employeeId: 'EMP1001',
    email: 'ayush.jena@company.com',
    name: 'Ayush Kumar Jena',
    role: 'employee',
    designation: 'Software Engineer',
    department: 'Engineering',
    password: 'password123',
  },
  {
    id: 'usr-2',
    employeeId: 'ADMIN',
    email: 'admin@company.com',
    name: 'Ayush Kumar Jena',
    role: 'admin',
    designation: 'HR & System Administrator',
    department: 'Human Resources & Admin',
    password: 'admin123',
  },
  {
    id: 'usr-3',
    employeeId: 'EMP1002',
    email: 'siddharth.roy@company.com',
    name: 'Siddharth Roy',
    role: 'employee',
    designation: 'Backend Engineer',
    department: 'Engineering',
    password: 'password123',
  },
];

export const DEFAULT_PUNCH_STATE = {
  isCheckedIn: true,
  checkInTime: '09:15 AM',
  checkOutTime: null,
  totalHours: '06h 14m',
  lastPunchOut: '06:31 PM (Yesterday)',
};

export const DEFAULT_NOTIFICATION_PREFS = {
  leaveAlerts: true,
  punchReminder: true,
  payslipAlerts: true,
};
