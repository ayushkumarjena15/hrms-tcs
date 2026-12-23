import { DEMO_USERS } from '../data/demoAccounts';
import {
  ANNOUNCEMENTS,
  INITIAL_HR_REQUESTS,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_LEAVE_RULES,
  INITIAL_NOTIFICATIONS,
  INITIAL_OFFBOARDING_REQUESTS,
  INITIAL_ONBOARDING_RECORDS,
  INITIAL_POLICIES,
  INITIAL_REGULARIZATIONS,
  INITIAL_REIMBURSEMENTS,
  LEAVE_BALANCES,
  SEED_HOLIDAYS,
  TEAM_DIRECTORY,
} from '../data/mockHrmsData';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_STORAGE_KEY = 'trusent_hrms_auth_token';
const USER_STORAGE_KEY = 'trusent_hrms_auth_user';
const LOCAL_STORAGE_KEY = 'trusent_hrms_local_state_v4';

const DEFAULT_ATTENDANCE_CONFIG = {
  regularizationEnabled: true,
  allowSingle: true,
  allowMultiple: true,
  allowInterval: true,
  maxWindowHours: 48,
  requireManagerApproval: true,
  policyNote: 'Employees may regularize missed punches within 48 hours via Single, Multiple Dates, or Date Interval.',
  commandHistory: ['DEFAULT: Attendance regularization enabled (Single, Multiple, Interval, 48h window)'],
};

function todayDisplay() {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function nowTimeDisplay() {
  return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function createInitialOfflineState() {
  return {
    users: Object.values(DEMO_USERS).map((u) => ({ ...u, isActive: true })),
    employees: [...TEAM_DIRECTORY],
    profiles: {},
    punchState: {
      isCheckedIn: true,
      checkInTime: '09:15 AM',
      checkOutTime: null,
      totalHours: '06h 14m',
      lastPunchOut: '06:31 PM (Yesterday)',
    },
    punchLogs: [{ id: 1, employeeId: 'EMP1001', action: 'Check-In', time: '09:15 AM', location: 'Gurugram Office' }],
    regularizations: [...INITIAL_REGULARIZATIONS],
    leaveBalances: [...LEAVE_BALANCES],
    leaveRules: [...INITIAL_LEAVE_RULES],
    holidays: [...SEED_HOLIDAYS],
    leaveRequests: [...INITIAL_LEAVE_REQUESTS],
    hrRequests: [...INITIAL_HR_REQUESTS],
    reimbursements: [...INITIAL_REIMBURSEMENTS],
    onboardingRecords: [...INITIAL_ONBOARDING_RECORDS],
    offboardingRequests: [...INITIAL_OFFBOARDING_REQUESTS],
    announcements: [...ANNOUNCEMENTS],
    policies: [...INITIAL_POLICIES],
    notifications: [...INITIAL_NOTIFICATIONS],
    settings: {
      attendanceConfig: { ...DEFAULT_ATTENDANCE_CONFIG },
      securityConfig: { webDownloadAllowed: false, screenshotProtection: true, mobileOnlyDownloads: true, watermarkEnabled: true },
    },
    dbStatus: {
      connected: true,
      provider: 'Browser Local Storage (Offline Fallback)',
      host: 'localStorage',
      version: 'v4',
    },
  };
}

function loadOfflineState() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialOfflineState();
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return { ...createInitialOfflineState(), ...JSON.parse(raw) };
  } catch {
    return createInitialOfflineState();
  }
}

function saveOfflineState(state) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function storeAuthSession(token, user) {
  if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
  if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    const netErr = new Error('Backend server unreachable. Switched to local storage mode.');
    netErr.isNetworkError = true;
    throw netErr;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function computeNextId(list, prefix, minBase) {
  let max = minBase;
  for (const item of list) {
    const n = Number.parseInt(String(item.id || '').replace(/\D+/g, ''), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return `${prefix}${max + 1}`;
}

export const hrmsApi = {
  async checkHealth() {
    try {
      return await apiRequest('/health');
    } catch {
      return { ok: false, offline: true };
    }
  },

  async login({ identifier, password }) {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      storeAuthSession(data.token, data.user);
      return { ...data, mode: 'server' };
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const clean = String(identifier || '').trim().toLowerCase();
      const matched = Object.values(DEMO_USERS).find(
        (u) => u.email.toLowerCase() === clean || u.employeeId.toLowerCase() === clean
      );
      if (!matched) {
        throw new Error('Offline mode: use one of the Trusent demo accounts or start the API server.');
      }
      const token = `offline-${matched.role}-${Date.now()}`;
      storeAuthSession(token, matched);
      return { user: matched, token, mode: 'offline' };
    }
  },

  async ssoLogin({ provider, email, roleHint }) {
    try {
      const data = await apiRequest('/auth/sso', {
        method: 'POST',
        body: JSON.stringify({ provider, email, roleHint }),
      });
      storeAuthSession(data.token, data.user);
      return { ...data, mode: 'server' };
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const clean = String(email || '').trim().toLowerCase();
      const matched =
        Object.values(DEMO_USERS).find((u) => u.email.toLowerCase() === clean || u.role === roleHint) ||
        DEMO_USERS.employee;
      const token = `offline-sso-${matched.role}-${Date.now()}`;
      storeAuthSession(token, matched);
      return { user: matched, token, provider, mode: 'offline' };
    }
  },

  async register({ name, email, employeeId, designation, department, password, role }) {
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, employeeId, designation, department, password, role }),
      });
      storeAuthSession(data.token, data.user);
      return { ...data, mode: 'server' };
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const user = {
        id: `usr-offline-${Date.now()}`,
        employeeId: (employeeId || `EMP${Math.floor(1100 + Math.random() * 800)}`).toUpperCase(),
        name,
        email,
        role: role || 'employee',
        designation: designation || 'Software Engineer',
        department: department || 'Engineering',
      };
      const token = `offline-${user.role}-${Date.now()}`;
      storeAuthSession(token, user);
      return { user, token, mode: 'offline' };
    }
  },

  async changePassword({ currentPassword, newPassword }) {
    try {
      return await apiRequest('/auth/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      return { updated: true };
    }
  },

  async listUsers() {
    try {
      return await apiRequest('/users');
    } catch (err) {
      if (!err.isNetworkError) throw err;
      return { users: loadOfflineState().users };
    }
  },

  async updateUserRole(id, patch) {
    try {
      return await apiRequest(`/users/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.users = state.users.map((u) => (u.id === id ? { ...u, ...patch } : u));
      saveOfflineState(state);
      return { user: state.users.find((u) => u.id === id) };
    }
  },

  async getBootstrap() {
    try {
      const data = await apiRequest('/bootstrap');
      return { ...data, mode: 'server' };
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const offline = loadOfflineState();
      return {
        ...offline,
        user: getStoredUser(),
        mode: 'offline',
      };
    }
  },

  async punchAttendance(payload) {
    try {
      return await apiRequest('/attendance/punch', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const now = nowTimeDisplay();
      const nextCheckedIn = !state.punchState.isCheckedIn;
      state.punchState = nextCheckedIn
        ? { ...state.punchState, isCheckedIn: true, checkInTime: now, checkOutTime: null }
        : { ...state.punchState, isCheckedIn: false, checkOutTime: now, lastPunchOut: `${now} (Today)`, totalHours: '08h 42m' };
      state.punchLogs = [
        { id: Date.now(), employeeId: payload.employeeId || 'EMP1001', action: nextCheckedIn ? 'Check-In' : 'Check-Out', time: now, location: payload.location || 'Gurugram Office' },
        ...state.punchLogs.slice(0, 9),
      ];
      saveOfflineState(state);
      return { punchState: state.punchState, punchLogs: state.punchLogs };
    }
  },

  async submitRegularization(payload) {
    try {
      return await apiRequest('/attendance/regularizations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      if (state.settings?.attendanceConfig?.regularizationEnabled === false) {
        throw new Error('Attendance regularization is disabled by company policy.');
      }
      const regularization = {
        id: computeNextId(state.regularizations, 'REG-', 201),
        ...payload,
        status: 'Pending',
      };
      state.regularizations = [regularization, ...state.regularizations];
      saveOfflineState(state);
      return { regularization };
    }
  },

  async updateRegularizationStatus(id, status) {
    try {
      return await apiRequest(`/attendance/regularizations/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.regularizations = state.regularizations.map((r) => (r.id === id ? { ...r, status } : r));
      saveOfflineState(state);
      return { regularization: state.regularizations.find((r) => r.id === id) };
    }
  },

  async deleteRegularization(id) {
    try {
      return await apiRequest(`/attendance/regularizations/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.regularizations = state.regularizations.filter((r) => r.id !== id);
      saveOfflineState(state);
      return { deletedId: id };
    }
  },

  async applyLeave(payload) {
    try {
      return await apiRequest('/leaves', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const leaveRequest = {
        id: computeNextId(state.leaveRequests, 'LR-', 1042),
        approverChain: 'Arvind Mohanty (Manager) → Neha Tiwari (HR Admin)',
        isProxy: false,
        ...payload,
        status: 'Pending',
        appliedOn: todayDisplay(),
      };
      state.leaveRequests = [leaveRequest, ...state.leaveRequests];
      saveOfflineState(state);
      return { leaveRequest };
    }
  },

  async applyProxyLeave(payload) {
    try {
      return await apiRequest('/leaves/proxy', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const leaveRequest = {
        id: computeNextId(state.leaveRequests, 'LR-', 1042),
        employee: payload.reporteeName,
        type: payload.type || 'Earned Leave',
        from: payload.from,
        to: payload.to,
        days: Number(payload.days || 1),
        reason: payload.reason || 'Year-end proxy utilization by Admin',
        approverChain: 'Proxy Year-End Leave by Admin',
        isProxy: true,
        status: 'Approved (Proxy)',
        appliedOn: todayDisplay(),
      };
      state.leaveRequests = [leaveRequest, ...state.leaveRequests];
      saveOfflineState(state);
      return { leaveRequest };
    }
  },

  async updateLeaveStatus(id, status) {
    try {
      return await apiRequest(`/leaves/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const target = state.leaveRequests.find((l) => l.id === id);
      state.leaveRequests = state.leaveRequests.map((l) => (l.id === id ? { ...l, status } : l));
      if (target && target.status === 'Pending' && status === 'Approved') {
        state.leaveBalances = state.leaveBalances.map((b) =>
          target.type.toLowerCase().includes(b.type.toLowerCase()) ? { ...b, used: b.used + Number(target.days || 1) } : b
        );
      }
      saveOfflineState(state);
      return { leaveRequest: state.leaveRequests.find((l) => l.id === id) };
    }
  },

  async deleteLeaveRequest(id) {
    try {
      return await apiRequest(`/leaves/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.leaveRequests = state.leaveRequests.filter((l) => l.id !== id);
      saveOfflineState(state);
      return { deletedId: id };
    }
  },

  async createLeaveRule(rule) {
    try {
      return await apiRequest('/leave-rules', { method: 'POST', body: JSON.stringify(rule) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const created = { id: `rule-${Date.now()}`, ...rule };
      state.leaveRules = [created, ...state.leaveRules];
      saveOfflineState(state);
      return { rule: created };
    }
  },

  async updateLeaveRule(id, patch) {
    try {
      return await apiRequest(`/leave-rules/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.leaveRules = state.leaveRules.map((r) => (r.id === id ? { ...r, ...patch } : r));
      saveOfflineState(state);
      return { rule: state.leaveRules.find((r) => r.id === id) };
    }
  },

  async deleteLeaveRule(id) {
    try {
      return await apiRequest(`/leave-rules/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.leaveRules = state.leaveRules.filter((r) => r.id !== id);
      saveOfflineState(state);
      return { deletedId: id };
    }
  },

  async runAutoLapse(balanceId, maxAccumulation) {
    try {
      return await apiRequest(`/leave-balances/${balanceId}/auto-lapse`, {
        method: 'POST',
        body: JSON.stringify({ maxAccumulation }),
      });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.leaveBalances = state.leaveBalances.map((b) => {
        if (b.id !== balanceId) return b;
        const avail = Number(b.total) + Number(b.carryForward || 0) - Number(b.used || 0);
        const excess = Math.max(0, avail - Number(maxAccumulation || 30));
        return {
          ...b,
          lapsed: Number(b.lapsed || 0) + excess,
          carryForward: Math.max(0, Number(b.carryForward || 0) - excess),
        };
      });
      saveOfflineState(state);
      return { balance: state.leaveBalances.find((b) => b.id === balanceId) };
    }
  },

  async addHoliday(holiday) {
    try {
      return await apiRequest('/holidays', { method: 'POST', body: JSON.stringify(holiday) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const created = { id: `h-${Date.now()}`, ...holiday };
      state.holidays = [created, ...state.holidays];
      saveOfflineState(state);
      return { holiday: created };
    }
  },

  async deleteHoliday(id) {
    try {
      return await apiRequest(`/holidays/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.holidays = state.holidays.filter((h) => h.id !== id);
      saveOfflineState(state);
      return { deletedId: id };
    }
  },

  async raiseHrRequest(payload) {
    try {
      return await apiRequest('/hr-requests', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const hrRequest = {
        id: computeNextId(state.hrRequests, 'REQ-', 408),
        ...payload,
        status: 'Awaiting Approval',
        createdAt: todayDisplay(),
      };
      state.hrRequests = [hrRequest, ...state.hrRequests];
      saveOfflineState(state);
      return { hrRequest };
    }
  },

  async resolveHrRequest(id, status = 'Resolved') {
    try {
      return await apiRequest(`/hr-requests/${id}/resolve`, { method: 'PATCH', body: JSON.stringify({ status }) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.hrRequests = state.hrRequests.map((r) => (r.id === id ? { ...r, status } : r));
      saveOfflineState(state);
      return { hrRequest: state.hrRequests.find((r) => r.id === id) };
    }
  },

  async addReimbursement(payload) {
    try {
      return await apiRequest('/reimbursements', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const reimbursement = {
        id: computeNextId(state.reimbursements, 'RMB-', 214),
        ...payload,
        status: 'Pending',
      };
      state.reimbursements = [reimbursement, ...state.reimbursements];
      saveOfflineState(state);
      return { reimbursement };
    }
  },

  async updateReimbursementStatus(id, status) {
    try {
      return await apiRequest(`/reimbursements/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.reimbursements = state.reimbursements.map((r) => (r.id === id ? { ...r, status } : r));
      saveOfflineState(state);
      return { reimbursement: state.reimbursements.find((r) => r.id === id) };
    }
  },

  async createOnboarding(payload) {
    try {
      return await apiRequest('/onboarding', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const record = { id: computeNextId(state.onboardingRecords, 'ONB-', 101), ...payload };
      state.onboardingRecords = [record, ...state.onboardingRecords];
      saveOfflineState(state);
      return { record };
    }
  },

  async updateOnboarding(id, patch) {
    try {
      return await apiRequest(`/onboarding/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.onboardingRecords = state.onboardingRecords.map((r) => (r.id === id ? { ...r, ...patch } : r));
      saveOfflineState(state);
      return { record: state.onboardingRecords.find((r) => r.id === id) };
    }
  },

  async deleteOnboarding(id) {
    try {
      return await apiRequest(`/onboarding/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.onboardingRecords = state.onboardingRecords.filter((r) => r.id !== id);
      saveOfflineState(state);
      return { deletedId: id };
    }
  },

  async createOffboarding(payload) {
    try {
      return await apiRequest('/offboarding', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const request = {
        id: computeNextId(state.offboardingRequests, 'RES-', 201),
        ...payload,
        approvals: [
          { level: 1, roleKey: 'manager', title: 'Level 1 · Reporting Manager', approver: 'Arvind Mohanty', status: 'Pending', note: '' },
          { level: 2, roleKey: 'ops_admin', title: 'Level 2 · Operations Admin (Assets & Access)', approver: 'Rajesh Nair', status: 'Pending', note: '' },
          { level: 3, roleKey: 'hr_admin', title: 'Level 3 · HR Admin (Exit Interview & F&F)', approver: 'Neha Tiwari', status: 'Pending', note: '' },
          { level: 4, roleKey: 'super_admin', title: 'Level 4 · Super Admin / Finance Sign-off', approver: 'Vikramaditya Mehta', status: 'Pending', note: '' },
        ],
        checklist: [
          { id: 'chk-1', label: 'Knowledge Transfer & Handover Doc Submitted', done: Boolean(payload.handoverNotes) },
          { id: 'chk-2', label: 'Company Laptop, Charger & RFID Card Returned', done: false },
          { id: 'chk-3', label: 'Full & Final Settlement / Leave Encashment Verified', done: false },
          { id: 'chk-4', label: 'Exit Interview Completed', done: false },
        ],
        status: 'Pending L1 Manager',
      };
      state.offboardingRequests = [request, ...state.offboardingRequests];
      saveOfflineState(state);
      return { request };
    }
  },

  async approveOffboarding(id, payload) {
    try {
      return await apiRequest(`/offboarding/${id}/approve`, { method: 'PATCH', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.offboardingRequests = state.offboardingRequests.map((req) => {
        if (req.id !== id) return req;
        const approvals = req.approvals.map((a) =>
          a.level === Number(payload.level) ? { ...a, status: payload.decision, note: payload.note || a.note } : a
        );
        const status =
          payload.decision === 'Rejected'
            ? `Rejected at L${payload.level}`
            : approvals.every((a) => a.status === 'Approved')
            ? 'Approved for Relieving'
            : `Pending L${approvals.find((a) => a.status === 'Pending')?.level || 4}`;
        return { ...req, approvals, status };
      });
      saveOfflineState(state);
      return { request: state.offboardingRequests.find((r) => r.id === id) };
    }
  },

  async toggleOffboardingChecklist(id, itemId) {
    try {
      return await apiRequest(`/offboarding/${id}/checklist/${itemId}`, { method: 'PATCH' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.offboardingRequests = state.offboardingRequests.map((req) =>
        req.id === id
          ? { ...req, checklist: req.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)) }
          : req
      );
      saveOfflineState(state);
      return { request: state.offboardingRequests.find((r) => r.id === id) };
    }
  },

  async addEmployee(payload) {
    try {
      return await apiRequest('/employees', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const employee = { id: computeNextId(state.employees, 'EMP', 1007), ...payload, status: 'Present', checkIn: '09:30 AM' };
      state.employees = [...state.employees, employee];
      saveOfflineState(state);
      return { employee };
    }
  },

  async addAnnouncement(payload) {
    try {
      return await apiRequest('/announcements', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const announcement = { id: `ann-${Date.now()}`, ...payload, date: todayDisplay() };
      state.announcements = [announcement, ...state.announcements];
      saveOfflineState(state);
      return { announcement };
    }
  },

  async deleteAnnouncement(id) {
    try {
      return await apiRequest(`/announcements/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.announcements = state.announcements.filter((a) => a.id !== id);
      saveOfflineState(state);
      return { deletedId: id };
    }
  },

  async addPolicy(payload) {
    try {
      return await apiRequest('/policies', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const policy = { id: `pol-${Date.now()}`, ...payload, updated: todayDisplay(), acknowledgedBy: [] };
      state.policies = [policy, ...state.policies];
      saveOfflineState(state);
      return { policy };
    }
  },

  async updatePolicy(id, patch) {
    try {
      return await apiRequest(`/policies/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.policies = state.policies.map((p) => (p.id === id ? { ...p, ...patch, updated: todayDisplay() } : p));
      saveOfflineState(state);
      return { policy: state.policies.find((p) => p.id === id) };
    }
  },

  async uploadPolicyPdf(id, pdfName) {
    try {
      return await apiRequest(`/policies/${id}/pdf`, { method: 'POST', body: JSON.stringify({ pdfName }) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.policies = state.policies.map((p) => (p.id === id ? { ...p, pdfName, updated: todayDisplay() } : p));
      saveOfflineState(state);
      return { policy: state.policies.find((p) => p.id === id) };
    }
  },

  async acknowledgePolicy(id, employeeId) {
    try {
      return await apiRequest(`/policies/${id}/acknowledge`, { method: 'POST', body: JSON.stringify({ employeeId }) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.policies = state.policies.map((p) => {
        if (p.id !== id) return p;
        const set = new Set(p.acknowledgedBy || []);
        set.add(employeeId);
        return { ...p, acknowledgedBy: [...set] };
      });
      saveOfflineState(state);
      return { policy: state.policies.find((p) => p.id === id) };
    }
  },

  async deletePolicy(id) {
    try {
      return await apiRequest(`/policies/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.policies = state.policies.filter((p) => p.id !== id);
      saveOfflineState(state);
      return { deletedId: id };
    }
  },

  async markAllNotificationsRead() {
    try {
      return await apiRequest('/notifications/read-all', { method: 'POST' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.notifications = state.notifications.map((n) => ({ ...n, unread: false }));
      saveOfflineState(state);
      return { notifications: state.notifications };
    }
  },

  async saveProfile(persona, employeeId, data) {
    try {
      return await apiRequest(`/profile/${persona}`, { method: 'PUT', body: JSON.stringify({ employeeId, data }) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.profiles[persona] = data;
      saveOfflineState(state);
      return { profile: data };
    }
  },

  async saveSetting(key, value) {
    try {
      return await apiRequest(`/settings/${key}`, { method: 'PUT', body: JSON.stringify({ value }) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.settings = { ...state.settings, [key]: value };
      saveOfflineState(state);
      return { key, value };
    }
  },

  async sendAttendanceCommand(command) {
    try {
      return await apiRequest('/settings/attendance/command', {
        method: 'POST',
        body: JSON.stringify({ command }),
      });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const cur = state.settings.attendanceConfig || DEFAULT_ATTENDANCE_CONFIG;
      const lower = String(command || '').toLowerCase();
      const next = {
        ...cur,
        regularizationEnabled: lower.includes('disable') && !lower.includes('single') && !lower.includes('multiple') && !lower.includes('interval') ? false : lower.includes('enable') ? true : cur.regularizationEnabled,
        commandHistory: [`[${todayDisplay()}] ${command}`, ...(cur.commandHistory || [])].slice(0, 8),
      };
      state.settings.attendanceConfig = next;
      saveOfflineState(state);
      return { attendanceConfig: next };
    }
  },

  async resetDemoDatabase() {
    try {
      return await apiRequest('/admin/reset', { method: 'POST' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const fresh = createInitialOfflineState();
      saveOfflineState(fresh);
      return { ...fresh, user: getStoredUser(), mode: 'offline' };
    }
  },
};
