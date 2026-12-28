import { reportSave } from '../utils/unsavedChanges';

export const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_STORAGE_KEY = 'trusent_hrms_auth_token';
const USER_STORAGE_KEY = 'trusent_hrms_auth_user';
const ACTIVE_COMPANY_KEY = 'trusent_hrms_active_company';

export function getStoredActiveCompanyId() {
  return localStorage.getItem(ACTIVE_COMPANY_KEY) || '';
}

export function setStoredActiveCompanyId(companyId) {
  if (companyId) localStorage.setItem(ACTIVE_COMPANY_KEY, companyId);
  else localStorage.removeItem(ACTIVE_COMPANY_KEY);
}

export function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_STORAGE_KEY));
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
    reportSave('failed');
    throw err;
  }
}

export const apiRequest = (path, options = {}) => reportsSave(options.method, () => sendRequest(path, options));

async function sendRequest(path, options) {
  const token = getAuthToken();
  const activeCid = getStoredUser()?.role === 'super_admin' ? getStoredActiveCompanyId() : '';

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(activeCid ? { 'X-Company-Id': activeCid } : {}),
      },
    });
  } catch {
    throw new Error('Cannot reach the server. Please check your connection and try again.');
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

const send = (method, path, body) =>
  apiRequest(path, { method, ...(body !== undefined && { body: JSON.stringify(body) }) });

export const hrmsApi = {
  async login({ employeeCode, password }) {
    const data = await send('POST', '/auth/login', { employeeCode, password });
    storeAuthSession(data.token, data.user);
    setStoredActiveCompanyId(data.user.role === 'super_admin' ? data.user.companyId || '' : '');
    return data;
  },

  finishTutorial: () => send('POST', '/auth/tutorial-done'),

  async changePassword({ currentPassword, newPassword }) {
    const data = await send('POST', '/auth/password', { currentPassword, newPassword });
    // The old session has ended, so continue with the new one.
    storeAuthSession(data.token, data.user);
    return data;
  },

  async getBootstrap(companyId = '') {
    const isSuperAdmin = getStoredUser()?.role === 'super_admin';
    const targetCid = isSuperAdmin ? companyId || getStoredActiveCompanyId() : '';
    const data = await apiRequest(targetCid ? `/bootstrap?companyId=${encodeURIComponent(targetCid)}` : '/bootstrap');
    if (data.user?.role === 'super_admin' && data.activeCompanyId) setStoredActiveCompanyId(data.activeCompanyId);
    return data;
  },

  listUsers: () => apiRequest('/users'),
  updateUserRole: (id, patch) => send('PATCH', `/users/${id}/role`, patch),

  createCompany: (payload) => send('POST', '/companies', payload),
  updateCompany: (id, payload) => send('PATCH', `/companies/${id}`, payload),

  punchAttendance: (payload) => send('POST', '/attendance/punch', payload),
  proxyAttendance: (payload) => send('POST', '/attendance/proxy', payload),
  submitRegularization: (payload) => send('POST', '/attendance/regularizations', payload),
  updateRegularizationStatus: (id, status) => send('PATCH', `/attendance/regularizations/${id}/status`, { status }),
  deleteRegularization: (id) => send('DELETE', `/attendance/regularizations/${id}`),
  sendAttendanceCommand: (command) => send('POST', '/settings/attendance/command', { command }),

  applyLeave: (payload) => send('POST', '/leaves', payload),
  applyProxyLeave: (payload) => send('POST', '/leaves/proxy', payload),
  updateLeaveStatus: (id, status) => send('PATCH', `/leaves/${id}/status`, { status }),
  editLeave: (id, patch) => send('PUT', `/leaves/${id}`, patch),
  withdrawLeave: (id) => send('PATCH', `/leaves/${id}/withdraw`),
  deleteLeaveRequest: (id) => send('DELETE', `/leaves/${id}`),
  createLeaveRule: (rule) => send('POST', '/leave-rules', rule),
  updateLeaveRule: (id, patch) => send('PUT', `/leave-rules/${id}`, patch),
  deleteLeaveRule: (id) => send('DELETE', `/leave-rules/${id}`),
  runAutoLapse: (balanceId, maxAccumulation) =>
    send('POST', `/leave-balances/${balanceId}/auto-lapse`, { maxAccumulation }),
  addHoliday: (holiday) => send('POST', '/holidays', holiday),
  deleteHoliday: (id) => send('DELETE', `/holidays/${id}`),

  raiseHrRequest: (payload) => send('POST', '/hr-requests', payload),
  resolveHrRequest: (id) => send('PATCH', `/hr-requests/${id}/resolve`),
  addReimbursement: (payload) => send('POST', '/reimbursements', payload),
  updateReimbursementStatus: (id, status) => send('PATCH', `/reimbursements/${id}/status`, { status }),

  createOnboarding: (payload) => send('POST', '/onboarding', payload),
  updateOnboarding: (id, patch) => send('PATCH', `/onboarding/${id}`, patch),
  deleteOnboarding: (id) => send('DELETE', `/onboarding/${id}`),
  createOffboarding: (payload) => send('POST', '/offboarding', payload),
  approveOffboarding: (id, payload) => send('PATCH', `/offboarding/${id}/approve`, payload),
  toggleOffboardingChecklist: (id, itemId) => send('PATCH', `/offboarding/${id}/checklist/${itemId}`),

  addEmployee: (payload) => send('POST', '/employees', payload),
  updateEmployee: (id, payload) => send('PUT', `/employees/${id}`, payload),
  deleteEmployee: (id) => send('DELETE', `/employees/${id}`),
  /** Creates the employee's login, or resets its password. Returns a temporary password once. */
  issueLogin: (employeeId) => send('POST', `/employees/${employeeId}/login`),
  setLoginActive: (employeeId, isActive) => send('PATCH', `/employees/${employeeId}/login`, { isActive }),

  addAnnouncement: (payload) => send('POST', '/announcements', payload),
  deleteAnnouncement: (id) => send('DELETE', `/announcements/${id}`),
  addPolicy: (payload) => send('POST', '/policies', payload),
  updatePolicy: (id, patch) => send('PUT', `/policies/${id}`, patch),
  uploadPolicyPdf: (id, pdfName) => send('POST', `/policies/${id}/pdf`, { pdfName }),
  acknowledgePolicy: (id, confirmed) => send('POST', `/policies/${id}/acknowledge`, { confirmed }),
  deletePolicy: (id) => send('DELETE', `/policies/${id}`),
  markAllNotificationsRead: () => send('POST', '/notifications/read-all'),

  saveProfile: (data) => send('PUT', '/profile', { data }),
  sendContactCode: ({ mobile, email }) => send('POST', '/profile/contact/code', { mobile, email }),
  verifyContactCode: (code) => send('POST', '/profile/contact/verify', { code }),

  getPayroll: (employeeId, taxYear) => apiRequest(`/payroll/${employeeId}/${taxYear}`),
  /** part: 'declaration' (the employee or HR) or 'salary' (HR only) */
  savePayroll: (employeeId, taxYear, part, data) => send('PUT', `/payroll/${employeeId}/${taxYear}/${part}`, data),

  getPayrollFile: (employeeId, taxYear, claim) => apiRequest(`/payroll/${employeeId}/${taxYear}/files/${claim}`),
  savePayrollProof: (employeeId, taxYear, claim, data) => send('PUT', `/payroll/${employeeId}/${taxYear}/proofs/${claim}`, data),
  /** HR Admin only: { status: 'Approved', amount } or { status: 'Rejected', note }, with the uploadedAt of the file that was checked */
  decidePayrollProof: (employeeId, taxYear, claim, decision) => send('PATCH', `/payroll/${employeeId}/${taxYear}/proofs/${claim}`, decision),
  savePayrollCertificate: (employeeId, taxYear, data) => send('PUT', `/payroll/${employeeId}/${taxYear}/certificate`, data),
  async getPayrollReport(taxYear) {
    const employees = [];
    let after = '';
    do {
      const part = await apiRequest(`/payroll-report/${taxYear}?after=${encodeURIComponent(after)}`);
      employees.push(...part.employees);
      after = part.next;
    } while (after);
    return employees;
  },

  saveSetting: (key, value) => send('PUT', `/settings/${key}`, { value }),
};
