import { DEMO_MODE } from '../config';
import { reportSave } from '../utils/unsavedChanges';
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
  OFFLINE_COMPANY_BUNDLES,
  SEED_COMPANIES,
  SEED_HOLIDAYS,
  TEAM_DIRECTORY,
} from '../data/mockHrmsData';

export const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_STORAGE_KEY = 'trusent_hrms_auth_token';
const USER_STORAGE_KEY = 'trusent_hrms_auth_user';
const ACTIVE_COMPANY_KEY = 'trusent_hrms_active_company';
const LOCAL_COMPANIES_KEY = 'trusent_hrms_local_companies_v1';
const LOCAL_STORAGE_KEY = 'trusent_hrms_local_state_v6';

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

function getLocalDateKey(offsetDays = 0) {
  const d = new Date();
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function normalizeOfflinePunchState(rawState, today = getLocalDateKey()) {
  if (!rawState || rawState.punchDate !== today) {
    const prevOut =
      rawState?.lastPunchOut ||
      (rawState?.checkOutTime ? `${rawState.checkOutTime} (${rawState.punchDate || 'Previous'})` : null);
    return {
      isCheckedIn: false,
      checkInTime: null,
      checkOutTime: null,
      totalHours: '00h 00m',
      lastPunchOut: prevOut,
      punchDate: today,
      hasPunchedInToday: false,
      hasPunchedOutToday: false,
      canPunchIn: true,
      canPunchOut: false,
      dailyLimitReached: false,
    };
  }
  const hasPunchedInToday = Boolean(rawState.checkInTime);
  const hasPunchedOutToday = Boolean(rawState.checkOutTime);
  const isCheckedIn = hasPunchedInToday && !hasPunchedOutToday && Boolean(rawState.isCheckedIn);
  return {
    ...rawState,
    isCheckedIn,
    hasPunchedInToday,
    hasPunchedOutToday,
    canPunchIn: !hasPunchedInToday,
    canPunchOut: hasPunchedInToday && !hasPunchedOutToday,
    dailyLimitReached: hasPunchedInToday && hasPunchedOutToday,
  };
}

function nowTimeDisplay() {
  return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatOfflineTo12Hour(raw, fallbackTime) {
  const text = String(raw || '').trim();
  if (!text) return fallbackTime;
  const ampm = text.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampm) return `${String(Number(ampm[1])).padStart(2, '0')}:${ampm[2]} ${ampm[3].toUpperCase()}`;
  const h24 = text.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!h24) return null;
  const hh24 = Number(h24[1]);
  const mer = hh24 >= 12 ? 'PM' : 'AM';
  return `${String(hh24 % 12 || 12).padStart(2, '0')}:${h24[2]} ${mer}`;
}

function createInitialOfflineState(companyId = 'cmp-trusent') {
  const today = getLocalDateKey(0);
  const yesterday = getLocalDateKey(-1);
  const twoDaysAgo = getLocalDateKey(-2);
  const bundle = OFFLINE_COMPANY_BUNDLES[companyId];

  if (companyId !== 'cmp-trusent') {
    const emptyPunch = normalizeOfflinePunchState(null, today);
    return {
      users: bundle?.users ? [...bundle.users] : [],
      employees: bundle?.employees ? [...bundle.employees] : [],
      profiles: {},
      punchState: emptyPunch,
      punchStatesByEmp: {},
      punchLogs: [],
      regularizations: [],
      leaveBalances: bundle?.leaveBalances ? [...bundle.leaveBalances] : [...LEAVE_BALANCES],
      leaveRules: [...INITIAL_LEAVE_RULES],
      holidays: bundle?.holidays ? [...bundle.holidays] : [...SEED_HOLIDAYS],
      leaveRequests: bundle?.leaveRequests ? [...bundle.leaveRequests] : [],
      hrRequests: bundle?.hrRequests ? [...bundle.hrRequests] : [],
      reimbursements: bundle?.reimbursements ? [...bundle.reimbursements] : [],
      onboardingRecords: bundle?.onboardingRecords ? [...bundle.onboardingRecords] : [],
      offboardingRequests: bundle?.offboardingRequests ? [...bundle.offboardingRequests] : [],
      announcements: bundle?.announcements ? [...bundle.announcements] : [],
      policies: bundle?.policies ? [...bundle.policies] : [],
      notifications: bundle?.notifications ? [...bundle.notifications] : [],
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

  const seedEmp1001Punch = normalizeOfflinePunchState(
    {
      isCheckedIn: true,
      checkInTime: '09:15 AM',
      checkOutTime: null,
      totalHours: '06h 14m',
      lastPunchOut: '06:31 PM (Yesterday)',
      punchDate: today,
    },
    today
  );
  return {
    users: Object.values(DEMO_USERS).map((u) => ({
      ...u,
      companyId: u.role === 'super_admin' ? null : 'cmp-trusent',
      isActive: true,
    })),
    employees: [...TEAM_DIRECTORY],
    profiles: {},
    punchState: seedEmp1001Punch,
    punchStatesByEmp: { EMP1001: seedEmp1001Punch },
    punchLogs: [
      { id: 5, employeeId: 'EMP1001', action: 'Check-In', time: '09:15 AM', location: 'Gurugram Office', punchDate: today },
      { id: 4, employeeId: 'EMP1001', action: 'Check-Out', time: '06:31 PM', location: 'Gurugram Office', punchDate: yesterday },
      { id: 3, employeeId: 'EMP1001', action: 'Check-In', time: '09:12 AM', location: 'Gurugram Office', punchDate: yesterday },
      { id: 2, employeeId: 'EMP1001', action: 'Check-Out', time: '06:18 PM', location: 'Gurugram Office', punchDate: twoDaysAgo },
      { id: 1, employeeId: 'EMP1001', action: 'Check-In', time: '09:20 AM', location: 'Gurugram Office', punchDate: twoDaysAgo },
    ],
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

export function getStoredActiveCompanyId() {
  return localStorage.getItem(ACTIVE_COMPANY_KEY) || '';
}

export function setStoredActiveCompanyId(companyId) {
  if (companyId) localStorage.setItem(ACTIVE_COMPANY_KEY, companyId);
  else localStorage.removeItem(ACTIVE_COMPANY_KEY);
}

function loadOfflineCompanies() {
  try {
    const raw = localStorage.getItem(LOCAL_COMPANIES_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_COMPANIES_KEY, JSON.stringify(SEED_COMPANIES));
      return [...SEED_COMPANIES];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_COMPANIES];
  }
}

function saveOfflineCompanies(list) {
  try {
    localStorage.setItem(LOCAL_COMPANIES_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

function resolveOfflineCompanyId(explicitId) {
  const user = getStoredUser();
  if (user?.role === 'super_admin') {
    return explicitId || getStoredActiveCompanyId() || 'cmp-trusent';
  }
  const userCid = user?.companyId || 'cmp-trusent';
  if (explicitId && explicitId !== userCid) {
    throw new Error('Only a Super Admin can switch or manage multiple companies.');
  }
  return userCid;
}

function loadOfflineState(companyId = resolveOfflineCompanyId()) {
  const storageKey = `${LOCAL_STORAGE_KEY}_${companyId}`;
  try {
    const base = createInitialOfflineState(companyId);
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      localStorage.setItem(storageKey, JSON.stringify(base));
      return base;
    }
    const parsed = JSON.parse(raw);
    const mergedBalances = (parsed.leaveBalances || base.leaveBalances)
      .filter((x) => !['EL', 'EL-W'].includes(String(x.code || '').toUpperCase()) && x.id !== 'el')
      .map((x) => (x.code === 'OTH' && x.type === 'Others' ? { ...x, type: 'Other' } : x));
    for (const b of base.leaveBalances) {
      if (!mergedBalances.some((x) => x.code === b.code || x.type === b.type)) {
        mergedBalances.push(b);
      }
    }
    const mergedRules = (parsed.leaveRules || base.leaveRules)
      .filter((x) => !['EL', 'EL-W'].includes(String(x.code || '').toUpperCase()))
      .map((x) => (x.code === 'OTH' && x.leaveType === 'Others' ? { ...x, leaveType: 'Other' } : x));
    for (const rule of base.leaveRules) {
      if (!mergedRules.some((x) => x.id === rule.id || x.code === rule.code)) {
        mergedRules.push(rule);
      }
    }
    return {
      ...base,
      ...parsed,
      leaveBalances: mergedBalances,
      leaveRules: mergedRules,
    };
  } catch {
    return createInitialOfflineState(companyId);
  }
}

function saveOfflineState(state, companyId = resolveOfflineCompanyId()) {
  try {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_${companyId}`, JSON.stringify(state));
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
  localStorage.removeItem(ACTIVE_COMPANY_KEY);
}

/** Sends a request, and tells the unsaved-changes check how each save ended. */
export async function reportsSave(method = 'GET', send) {
  if (method === 'GET') return send();
  reportSave('saving');
  try {
    const result = await send();
    reportSave('saved');
    return result;
  } catch (err) {
    // Without a server, demo mode saves in the browser instead.
    reportSave(err.isNetworkError ? 'saved' : 'failed');
    throw err;
  }
}

export const apiRequest = (path, options = {}) => reportsSave(options.method, () => sendRequest(path, options));

async function sendRequest(path, options) {
  const token = getAuthToken();
  const storedUser = getStoredUser();
  const activeCid = storedUser?.role === 'super_admin' ? getStoredActiveCompanyId() : '';
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(activeCid ? { 'X-Company-Id': activeCid } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    const netErr = new Error('Cannot reach the server. Please check your connection and try again.');
    // Only demo mode may continue with sample data saved in the browser.
    netErr.isNetworkError = DEMO_MODE;
    throw netErr;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.code = data.code;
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

  /** Demo mode only: opens the sample account of a role without a password. */
  async demoLogin(role) {
    try {
      const data = await apiRequest('/auth/demo', { method: 'POST', body: JSON.stringify({ role }) });
      storeAuthSession(data.token, data.user);
      setStoredActiveCompanyId(data.user.role === 'super_admin' ? data.user.companyId || '' : '');
      return { ...data, mode: 'server' };
    } catch (err) {
      if (!err.isNetworkError) throw err;
      return this.login({ employeeCode: DEMO_USERS[role]?.employeeId });
    }
  },

  async login({ employeeCode, password }) {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ employeeCode, password }),
      });
      storeAuthSession(data.token, data.user);
      setStoredActiveCompanyId(data.user.role === 'super_admin' ? data.user.companyId || '' : '');
      return { ...data, mode: 'server' };
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const clean = String(employeeCode || '').trim().toLowerCase();
      const extraUsers = Object.values(OFFLINE_COMPANY_BUNDLES).flatMap((b) => b.users || []);
      const allUsers = [
        ...Object.values(DEMO_USERS).map((u) => ({
          ...u,
          companyId: u.role === 'super_admin' ? null : 'cmp-trusent',
        })),
        ...extraUsers,
      ];
      const matched = allUsers.find((u) => u.employeeId.toLowerCase() === clean);
      if (!matched) {
        throw new Error('Offline mode: use one of the Trusent demo accounts or start the API server.');
      }
      const token = `offline-${matched.role}-${Date.now()}`;
      storeAuthSession(token, matched);
      setStoredActiveCompanyId(matched.role === 'super_admin' ? matched.companyId || '' : '');
      return { user: matched, token, mode: 'offline' };
    }
  },

  /** Demo mode only. On the live site HR creates the accounts. */
  async register({ name, email, designation, department, password }) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, designation, department, password }),
    });
    storeAuthSession(data.token, data.user);
    return data;
  },

  finishTutorial: () => apiRequest('/auth/tutorial-done', { method: 'POST' }),

  async changePassword({ currentPassword, newPassword }) {
    try {
      const data = await apiRequest('/auth/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      // The old session has ended, so continue with the new one.
      storeAuthSession(data.token, data.user);
      return data;
    } catch (err) {
      if (err.isNetworkError) throw new Error('The password can only be changed while the server is running.');
      throw err;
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

  async getBootstrap(companyId = '') {
    const storedUser = getStoredUser();
    const targetCid =
      storedUser?.role === 'super_admin'
        ? companyId || getStoredActiveCompanyId()
        : '';
    try {
      const path = targetCid ? `/bootstrap?companyId=${encodeURIComponent(targetCid)}` : '/bootstrap';
      const data = await apiRequest(path);
      if (data.user?.role === 'super_admin' && data.activeCompanyId) {
        setStoredActiveCompanyId(data.activeCompanyId);
      }
      return { ...data, mode: 'server' };
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const cid = resolveOfflineCompanyId(targetCid);
      const companies = loadOfflineCompanies();
      const activeCompany = companies.find((c) => c.id === cid) || companies[0];
      const offline = loadOfflineState(activeCompany.id);
      const empId = storedUser?.employeeId || 'EMP1001';
      const today = getLocalDateKey();
      const byEmp = offline.punchStatesByEmp || { EMP1001: offline.punchState };
      const punchState = normalizeOfflinePunchState(byEmp[empId], today);
      const punchLogs = (offline.punchLogs || []).filter((l) => l.employeeId === empId);
      const companiesWithStats = companies.map((c) => {
        const st = loadOfflineState(c.id);
        return {
          ...c,
          employeeCount: (st.employees || []).length,
          pendingLeavesCount: (st.leaveRequests || []).filter((l) => l.status === 'Pending').length,
          openTicketsCount: (st.hrRequests || []).filter((h) => h.status !== 'Resolved').length,
        };
      });
      return {
        ...offline,
        activeCompanyId: activeCompany.id,
        activeCompany,
        companies: storedUser?.role === 'super_admin' ? companiesWithStats : [activeCompany],
        profile: offline.profiles?.[empId] || {},
        demoMode: true,
        punchState,
        punchLogs,
        user: storedUser,
        mode: 'offline',
      };
    }
  },

  async listCompanies() {
    try {
      return await apiRequest('/companies');
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const companies = loadOfflineCompanies();
      const cid = resolveOfflineCompanyId();
      return { companies, activeCompanyId: cid };
    }
  },

  async createCompany(payload) {
    try {
      return await apiRequest('/companies', { method: 'POST', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const companies = loadOfflineCompanies();
      const name = String(payload?.name || '').trim();
      if (!name) throw new Error('Company name is required.');
      const code = String(payload?.code || name).toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 10) || 'CMP';
      const id = `cmp-${code.toLowerCase()}-${Date.now().toString().slice(-4)}`;
      const company = {
        id,
        code,
        name,
        legalName: payload.legalName || name,
        shortName: payload.shortName || name.split(/\s+/)[0] || code,
        tagline: payload.tagline || `${name} People Platform`,
        shift: payload.shift || 'General Shift (10:00 AM – 06:00 PM)',
        website: payload.website || `https://${code.toLowerCase()}.com/hrms`,
        officeAddress: payload.officeAddress || payload.location || 'Corporate HQ',
        location: payload.location || 'India',
        isActive: true,
        employeeCount: 0,
        pendingLeavesCount: 0,
        openTicketsCount: 0,
      };
      saveOfflineCompanies([...companies, company]);
      saveOfflineState(createInitialOfflineState(id), id);
      return { company };
    }
  },

  async updateCompany(id, payload) {
    try {
      return await apiRequest(`/companies/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const companies = loadOfflineCompanies().map((c) => (c.id === id ? { ...c, ...payload } : c));
      saveOfflineCompanies(companies);
      return { company: companies.find((c) => c.id === id) };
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
      const today = getLocalDateKey();
      const now = nowTimeDisplay();
      const empId = payload.employeeId || 'EMP1001';
      const byEmp = state.punchStatesByEmp || { EMP1001: state.punchState };
      const current = normalizeOfflinePunchState(byEmp[empId], today);

      const reqAction =
        payload.action === 'Check-In' || payload.action === 'in'
          ? 'Check-In'
          : payload.action === 'Check-Out' || payload.action === 'out'
          ? 'Check-Out'
          : current.canPunchIn
          ? 'Check-In'
          : current.canPunchOut
          ? 'Check-Out'
          : 'LIMIT_REACHED';

      if (current.dailyLimitReached || reqAction === 'LIMIT_REACHED') {
        throw new Error('Daily punch limit reached: only one Punch In and one Punch Out are allowed per day.');
      }
      if (reqAction === 'Check-In' && current.hasPunchedInToday) {
        throw new Error('You have already punched in today. Only one Punch In per day is allowed.');
      }
      if (reqAction === 'Check-Out' && !current.hasPunchedInToday) {
        throw new Error('Please Punch In first before punching out.');
      }
      if (reqAction === 'Check-Out' && current.hasPunchedOutToday) {
        throw new Error('You have already punched out today. Only one Punch Out per day is allowed.');
      }

      const updatedState = normalizeOfflinePunchState(
        reqAction === 'Check-In'
          ? {
              ...current,
              isCheckedIn: true,
              checkInTime: now,
              checkOutTime: null,
              totalHours: '00h 00m',
              punchDate: today,
            }
          : {
              ...current,
              isCheckedIn: false,
              checkOutTime: now,
              lastPunchOut: `${now} (Today)`,
              totalHours: '08h 42m',
              punchDate: today,
            },
        today
      );

      state.punchStatesByEmp = { ...byEmp, [empId]: updatedState };
      state.punchState = updatedState;
      state.punchLogs = [
        {
          id: Date.now(),
          employeeId: empId,
          action: reqAction,
          time: now,
          location: 'Device location',
          latitude: payload.latitude,
          longitude: payload.longitude,
          accuracy: payload.accuracy,
          punchDate: today,
        },
        ...(state.punchLogs || []).slice(0, 19),
      ];
      saveOfflineState(state);
      return {
        punchState: updatedState,
        punchLogs: state.punchLogs.filter((l) => l.employeeId === empId),
      };
    }
  },

  async proxyAttendance(payload) {
    try {
      return await apiRequest('/attendance/proxy', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      if (!['hr_admin', 'manager'].includes(payload.actorRole)) {
        throw new Error('Only a Reporting Manager or HR Admin can record proxy attendance.');
      }
      const state = loadOfflineState();
      const emp = (state.employees || []).find((e) => e.id === payload.employeeId);
      if (!emp) throw new Error('Employee not found in this company.');
      if (emp.id === payload.actorId) {
        throw new Error('Use your own Punch In / Punch Out card to mark your attendance.');
      }
      if (payload.actorRole === 'manager' && emp.reportingManagerId !== payload.actorId) {
        throw new Error('This person is not in your team.');
      }

      const today = getLocalDateKey();
      const targetDate = String(payload.punchDate || today).trim();
      if (targetDate > today) throw new Error('Proxy attendance cannot be logged for a future date.');

      const mode = payload.action || 'Full-Day';
      const byEmp = state.punchStatesByEmp || { EMP1001: state.punchState };
      const dateLogs = (state.punchLogs || []).filter(
        (l) => l.employeeId === emp.id && l.punchDate === targetDate
      );
      const hasIn = dateLogs.some((l) => l.action === 'Check-In');
      const hasOut = dateLogs.some((l) => l.action === 'Check-Out');

      const newEntries = [];
      const makeEntry = (action, timeStr) => ({
        id: Date.now() + Math.floor(Math.random() * 1000) + newEntries.length,
        employeeId: emp.id,
        employeeName: emp.name,
        action,
        time: timeStr,
        location: `Proxy · ${emp.location || emp.city || 'Office'}`,
        punchDate: targetDate,
        isProxy: true,
        proxyById: payload.actorId || null,
        proxyByName: payload.actorName || 'Manager / HR',
        proxyNote: String(payload.reason || '').trim(),
      });

      if (mode === 'Full-Day') {
        if (hasIn || hasOut) throw new Error(`Already punched on ${targetDate}.`);
        const inStr = formatOfflineTo12Hour(payload.inTime, '09:30 AM');
        const outStr = formatOfflineTo12Hour(payload.outTime, '06:30 PM');
        if (!inStr || !outStr) throw new Error('Please enter valid Check-In and Check-Out times.');
        newEntries.push(makeEntry('Check-Out', outStr), makeEntry('Check-In', inStr));
      } else if (mode === 'Check-In') {
        if (hasIn) throw new Error(`Already punched in on ${targetDate}.`);
        newEntries.push(makeEntry('Check-In', formatOfflineTo12Hour(payload.time || payload.inTime, nowTimeDisplay())));
      } else {
        if (!hasIn) throw new Error(`Cannot record Check-Out on ${targetDate} before Check-In.`);
        if (hasOut) throw new Error(`Already punched out on ${targetDate}.`);
        newEntries.push(makeEntry('Check-Out', formatOfflineTo12Hour(payload.time || payload.outTime, nowTimeDisplay())));
      }

      state.punchLogs = [...newEntries, ...(state.punchLogs || [])].slice(0, 60);
      if (targetDate === today) {
        const cur = normalizeOfflinePunchState(byEmp[emp.id], today);
        const latestIn = newEntries.find((l) => l.action === 'Check-In')?.time || cur.checkInTime;
        const latestOut = newEntries.find((l) => l.action === 'Check-Out')?.time || cur.checkOutTime;
        const nextEmpState = normalizeOfflinePunchState(
          {
            ...cur,
            isCheckedIn: Boolean(latestIn && !latestOut),
            checkInTime: latestIn,
            checkOutTime: latestOut,
            lastPunchOut: latestOut ? `${latestOut} (Today)` : cur.lastPunchOut,
            totalHours: latestOut ? '09h 00m' : '00h 00m',
            punchDate: today,
          },
          today
        );
        state.punchStatesByEmp = { ...byEmp, [emp.id]: nextEmpState };
        state.employees = (state.employees || []).map((e) =>
          e.id === emp.id ? { ...e, status: 'Present', checkIn: latestIn || e.checkIn } : e
        );
      }
      saveOfflineState(state);

      const allowedIds =
        payload.actorRole === 'manager'
          ? new Set((state.employees || []).filter((e) => e.reportingManagerId === payload.actorId).map((e) => e.id))
          : new Set((state.employees || []).map((e) => e.id));
      const updatedEmp = (state.employees || []).find((e) => e.id === emp.id);
      return {
        employee: updatedEmp,
        punchLogs: newEntries,
        teamPunches: (state.punchLogs || [])
          .filter((l) => l.punchDate === today && allowedIds.has(l.employeeId))
          .map((l) => ({
            ...l,
            employeeName: l.employeeName || (state.employees || []).find((e) => e.id === l.employeeId)?.name || l.employeeId,
          })),
      };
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
        employeeId: payload.employeeId,
        employee: state.employees.find((e) => e.id === payload.employeeId)?.name || payload.employeeId,
        type: payload.type || 'Casual Leave',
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

  async withdrawLeave(id) {
    try {
      return await apiRequest(`/leaves/${id}/withdraw`, { method: 'PATCH' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.leaveRequests = state.leaveRequests.map((l) =>
        l.id === id && l.status === 'Pending' ? { ...l, status: 'Withdrawn' } : l
      );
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
          { level: 2, roleKey: 'hr_admin', title: 'Level 2 · HR Admin (Assets, Exit Interview & F&F)', approver: 'Neha Tiwari', status: 'Pending', note: '' },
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
            : `Pending L${approvals.find((a) => a.status === 'Pending')?.level || 2}`;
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

  async updateEmployee(id, payload) {
    try {
      return await apiRequest(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.employees = state.employees.map((e) => (e.id === id ? { ...e, ...payload } : e));
      state.users = (state.users || []).map((u) =>
        u.employeeId === id
          ? {
              ...u,
              name: payload.name ?? u.name,
              email: payload.email ?? u.email,
              designation: payload.designation ?? u.designation,
              department: payload.department ?? u.department,
            }
          : u
      );
      saveOfflineState(state);
      return {
        employee: state.employees.find((e) => e.id === id),
        user: (state.users || []).find((u) => u.employeeId === id) || null,
      };
    }
  },

  async deleteEmployee(id) {
    try {
      return await apiRequest(`/employees/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.employees = state.employees
        .filter((e) => e.id !== id)
        .map((e) => (e.reportingManagerId === id ? { ...e, reportingManagerId: null } : e));
      state.users = (state.users || []).filter((u) => u.employeeId !== id);
      saveOfflineState(state);
      return { deletedId: id };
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

  async acknowledgePolicy(id, employeeId, confirmed = true) {
    if (!confirmed) {
      throw new Error('Please read the policy and tick the verification box first.');
    }
    try {
      return await apiRequest(`/policies/${id}/acknowledge`, {
        method: 'POST',
        body: JSON.stringify({ confirmed: true }),
      });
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

  async sendContactCode({ mobile, email }) {
    return apiRequest('/profile/contact/code', { method: 'POST', body: JSON.stringify({ mobile, email }) });
  },

  async verifyContactCode(code) {
    return apiRequest('/profile/contact/verify', { method: 'POST', body: JSON.stringify({ code }) });
  },

  async saveProfile(employeeId, data) {
    try {
      return await apiRequest('/profile', { method: 'PUT', body: JSON.stringify({ data }) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      state.profiles = { ...state.profiles, [employeeId]: data };
      saveOfflineState(state);
      return { profile: data };
    }
  },

  /** Creates the employee's login, or resets its password. Returns a temporary password once. */
  async issueLogin(employeeId) {
    return apiRequest(`/employees/${employeeId}/login`, { method: 'POST' });
  },

  async setLoginActive(employeeId, isActive) {
    return apiRequest(`/employees/${employeeId}/login`, { method: 'PATCH', body: JSON.stringify({ isActive }) });
  },

  async getPayroll(employeeId, taxYear) {
    try {
      return await apiRequest(`/payroll/${employeeId}/${taxYear}`);
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const person =
        state.employees.find((e) => e.id === employeeId) || state.users.find((u) => u.employeeId === employeeId) || {};
      return {
        employee: { ...person, id: employeeId, salaryMonthly: Number(person.salaryMonthly || 0) },
        taxYear,
        salary: null,
        declaration: null,
        ...state.payroll?.[`${employeeId}-${taxYear}`],
      };
    }
  },

  /** part: 'declaration' (the employee or HR) or 'salary' (HR only) */
  async savePayroll(employeeId, taxYear, part, data) {
    try {
      return await apiRequest(`/payroll/${employeeId}/${taxYear}/${part}`, { method: 'PUT', body: JSON.stringify(data) });
    } catch (err) {
      if (!err.isNetworkError) throw err;
      const state = loadOfflineState();
      const key = `${employeeId}-${taxYear}`;
      state.payroll = { ...state.payroll, [key]: { ...state.payroll?.[key], [part]: data } };
      saveOfflineState(state);
      return hrmsApi.getPayroll(employeeId, taxYear);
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
      const data = await apiRequest('/admin/reset', { method: 'POST' });
      setStoredActiveCompanyId(data.activeCompanyId || 'cmp-trusent');
      return data;
    } catch (err) {
      if (!err.isNetworkError) throw err;
      saveOfflineCompanies(SEED_COMPANIES);
      for (const cmp of SEED_COMPANIES) {
        saveOfflineState(createInitialOfflineState(cmp.id), cmp.id);
      }
      setStoredActiveCompanyId('cmp-trusent');
      return hrmsApi.getBootstrap('cmp-trusent');
    }
  },
};
