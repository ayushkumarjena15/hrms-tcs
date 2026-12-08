const API_BASE = '/api';
const LOCAL_CACHE_KEY = 'trusent_hrms_local_state_v3';
const AUTH_TOKEN_KEY = 'trusent_hrms_auth_token';
const OFFLINE_USER_KEY = 'trusent_hrms_offline_user';

export function getAuthToken() {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadOfflineUser() {
  try {
    const raw = window.localStorage.getItem(OFFLINE_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveOfflineUser(user) {
  try {
    if (user) {
      window.localStorage.setItem(OFFLINE_USER_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(OFFLINE_USER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.code = data?.code;
    throw err;
  }

  return data;
}

export const hrmsApi = {
  getHealth: () => request('/health'),

  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  getMe: () => request('/auth/me'),

  logout: () => request('/auth/logout', { method: 'POST' }),

  changePassword: (payload) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),

  getBootstrap: () => request('/bootstrap'),
  resetDb: () => request('/db/reset', { method: 'POST' }),

  addEmployee: (payload) =>
    request('/employees', { method: 'POST', body: JSON.stringify(payload) }),

  saveProfile: (personaKey, fields) =>
    request(`/profile/${personaKey}`, { method: 'PATCH', body: JSON.stringify(fields) }),

  punchAttendance: (payload) =>
    request('/attendance/punch', { method: 'POST', body: JSON.stringify(payload) }),

  submitRegularization: (payload) =>
    request('/attendance/regularizations', { method: 'POST', body: JSON.stringify(payload) }),

  deleteRegularization: (id) =>
    request(`/attendance/regularizations/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  applyLeave: (payload) =>
    request('/leaves', { method: 'POST', body: JSON.stringify(payload) }),

  updateLeaveStatus: (id, status) =>
    request(`/leaves/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  raiseHrRequest: (payload) =>
    request('/hr-requests', { method: 'POST', body: JSON.stringify(payload) }),

  resolveHrRequest: (id) =>
    request(`/hr-requests/${encodeURIComponent(id)}/resolve`, { method: 'PATCH' }),

  addReimbursement: (payload) =>
    request('/reimbursements', { method: 'POST', body: JSON.stringify(payload) }),

  updateReimbursementStatus: (id, status) =>
    request(`/reimbursements/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  postAnnouncement: (payload) =>
    request('/announcements', { method: 'POST', body: JSON.stringify(payload) }),

  createPolicy: (payload) =>
    request('/policies', { method: 'POST', body: JSON.stringify(payload) }),

  updatePolicy: (id, payload) =>
    request(`/policies/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deletePolicy: (id) =>
    request(`/policies/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  toggleAcknowledgePolicy: (id, employeeId) =>
    request(`/policies/${encodeURIComponent(id)}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ employeeId }),
    }),

  uploadPolicyPdf: (id, pdfName) =>
    request(`/policies/${encodeURIComponent(id)}/pdf`, {
      method: 'POST',
      body: JSON.stringify({ pdfName }),
    }),

  markAllNotificationsRead: () =>
    request('/notifications/mark-all-read', { method: 'PATCH' }),

  saveSetting: (key, value) =>
    request(`/settings/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      body: JSON.stringify(value),
    }),
};

export function loadLocalCache() {
  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalCache(snapshot) {
  try {
    window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
