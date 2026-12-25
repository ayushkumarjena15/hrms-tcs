import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  hrmsApi,
  setStoredActiveCompanyId,
} from '../api/hrmsApi';
import { lockDatabase } from '../api/databaseApi';
import { sortHolidays } from '../utils/holidays';
import { getDeviceLocation } from '../utils/location';
import { DEMO_MODE } from '../config';
import { getAllowedRoles, isAdminRole, isApproverRole, sanitizeRole } from '../data/demoAccounts';
import {
  ANNOUNCEMENTS,
  CELEBRATIONS,
  COMPANY,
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

const SUPER_ADMIN_HIDDEN_MENUS = new Set([
  'leaves',
  'payroll',
  'reimbursements',
  'requests',
  'onboarding',
  'offboarding',
  'policies',
  'helpdesk',
]);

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

export function useHrmsPortal() {
  const [authUser, setAuthUser] = useState(() => (getAuthToken() ? getStoredUser() : null));
  const [isHydrating, setIsHydrating] = useState(Boolean(getAuthToken()));
  const [dbMode, setDbMode] = useState('server');
  const [dbStatus, setDbStatus] = useState(null);

  const [persona, setPersona] = useState(() => sanitizeRole(getStoredUser()?.role || 'employee'));
  const [activeMenu, setActiveMenu] = useState(() => {
    const role = getStoredUser()?.role || 'employee';
    return role === 'employee' ? 'home' : 'home';
  });
  const [activeSub, setActiveSub] = useState('');

  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [activeCompanyId, setActiveCompanyId] = useState('cmp-trusent');
  const [isSwitchingCompany, setIsSwitchingCompany] = useState(false);
  const [employees, setEmployees] = useState(TEAM_DIRECTORY);
  const [profile, setProfile] = useState({});
  const [verifiedContact, setVerifiedContact] = useState(null);
  const [demoMode, setDemoMode] = useState(false);
  const [mobileVerified, setMobileVerified] = useState(false);

  const [punchState, setPunchState] = useState({
    isCheckedIn: true,
    checkInTime: '09:15 AM',
    checkOutTime: null,
    totalHours: '06h 14m',
    lastPunchOut: '06:31 PM (Yesterday)',
    hasPunchedInToday: true,
    hasPunchedOutToday: false,
    canPunchIn: false,
    canPunchOut: true,
    dailyLimitReached: false,
  });
  const [punchLogs, setPunchLogs] = useState(() => {
    const fmt = (offset) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    return [
      { id: 5, employeeId: 'EMP1001', action: 'Check-In', time: '09:15 AM', location: 'Gurugram Office', punchDate: fmt(0) },
      { id: 4, employeeId: 'EMP1001', action: 'Check-Out', time: '06:31 PM', location: 'Gurugram Office', punchDate: fmt(-1) },
      { id: 3, employeeId: 'EMP1001', action: 'Check-In', time: '09:12 AM', location: 'Gurugram Office', punchDate: fmt(-1) },
      { id: 2, employeeId: 'EMP1001', action: 'Check-Out', time: '06:18 PM', location: 'Gurugram Office', punchDate: fmt(-2) },
      { id: 1, employeeId: 'EMP1001', action: 'Check-In', time: '09:20 AM', location: 'Gurugram Office', punchDate: fmt(-2) },
    ];
  });
  const [teamPunches, setTeamPunches] = useState([]);
  const [attendanceConfig, setAttendanceConfig] = useState(DEFAULT_ATTENDANCE_CONFIG);
  const [regularizations, setRegularizations] = useState(INITIAL_REGULARIZATIONS);

  const [leaveBalances, setLeaveBalances] = useState(LEAVE_BALANCES);
  const [leaveRules, setLeaveRules] = useState(INITIAL_LEAVE_RULES);
  const [leaveApprovalStages, setLeaveApprovalStages] = useState([
    { id: 'stg-1', level: 1, role: 'Reporting Manager', rule: 'Mandatory first-level approval for all leaves' },
    { id: 'stg-2', level: 2, role: 'HR Admin', rule: 'Mandatory second-level approval for Earned / 3+ Day leaves' },
  ]);
  const [holidays, setHolidays] = useState(SEED_HOLIDAYS);
  const sortedHolidays = useMemo(() => sortHolidays(holidays), [holidays]);
  const [leaveRequests, setLeaveRequests] = useState(INITIAL_LEAVE_REQUESTS);
  const [hrRequests, setHrRequests] = useState(INITIAL_HR_REQUESTS);
  const [reimbursements, setReimbursements] = useState(INITIAL_REIMBURSEMENTS);
  const [onboardingRecords, setOnboardingRecords] = useState(INITIAL_ONBOARDING_RECORDS);
  const [offboardingRequests, setOffboardingRequests] = useState(INITIAL_OFFBOARDING_REQUESTS);

  const [announcements, setAnnouncements] = useState(ANNOUNCEMENTS);
  const [policies, setPolicies] = useState(INITIAL_POLICIES);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [celebrations, setCelebrations] = useState(DEMO_MODE ? CELEBRATIONS : []);
  const [salaryMode, setSalaryMode] = useState(false);

  const [toast, setToast] = useState(null);
  const [isPunching, setIsPunching] = useState(false);
  const [modals, setModals] = useState({ active: null, data: null });

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const applyBootstrap = useCallback((data) => {
    if (!data) return;
    if (data.mode) setDbMode(data.mode);
    if (data.dbStatus) setDbStatus(data.dbStatus);
    if (Array.isArray(data.companies)) setCompanies(data.companies);
    if (data.activeCompanyId) setActiveCompanyId(data.activeCompanyId);
    if (Array.isArray(data.users)) setUsers(data.users);
    if (Array.isArray(data.employees)) setEmployees(data.employees);
    setProfile(data.profile || {});
    setVerifiedContact(data.verifiedContact || null);
    setDemoMode(Boolean(data.demoMode));
    if (data.punchState) setPunchState(data.punchState);
    if (Array.isArray(data.punchLogs)) setPunchLogs(data.punchLogs);
    setTeamPunches(data.teamPunches || []);
    if (Array.isArray(data.regularizations)) setRegularizations(data.regularizations);
    if (Array.isArray(data.leaveBalances)) setLeaveBalances(data.leaveBalances);
    if (Array.isArray(data.leaveRules)) setLeaveRules(data.leaveRules);
    if (Array.isArray(data.holidays)) setHolidays(data.holidays);
    if (Array.isArray(data.leaveRequests)) setLeaveRequests(data.leaveRequests);
    if (Array.isArray(data.hrRequests)) setHrRequests(data.hrRequests);
    if (Array.isArray(data.reimbursements)) setReimbursements(data.reimbursements);
    if (Array.isArray(data.onboardingRecords)) setOnboardingRecords(data.onboardingRecords);
    if (Array.isArray(data.offboardingRequests)) setOffboardingRequests(data.offboardingRequests);
    if (Array.isArray(data.announcements)) setAnnouncements(data.announcements);
    if (Array.isArray(data.policies)) setPolicies(data.policies);
    if (Array.isArray(data.notifications)) setNotifications(data.notifications);
    if (data.settings?.attendanceConfig) setAttendanceConfig(data.settings.attendanceConfig);
    if (Array.isArray(data.settings?.leaveApprovalStages)) {
      setLeaveApprovalStages(data.settings.leaveApprovalStages);
    }
    if (data.user) {
      setAuthUser(data.user);
      setPersona(sanitizeRole(data.user.role || 'employee'));
    }
  }, []);

  const hydratePortal = useCallback(async () => {
    setIsHydrating(true);
    try {
      const data = await hrmsApi.getBootstrap();
      applyBootstrap(data);
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        setAuthUser(null);
      } else if (err.code === 'PASSWORD_CHANGE_REQUIRED') {
        setAuthUser((user) => ({ ...user, mustChangePassword: true }));
      } else {
        // Without data from the server there is nothing real to show. The session is kept for a retry.
        setAuthUser(null);
        showToast(err.message, 'info');
      }
    } finally {
      setIsHydrating(false);
    }
  }, [applyBootstrap, showToast]);

  useEffect(() => {
    if (authUser && getAuthToken()) {
      hydratePortal();
    } else {
      setIsHydrating(false);
    }
  }, [hydratePortal]);

  const currentEmployeeId = authUser?.employeeId || '';
  const isAdminPersona = isAdminRole(persona);
  const isApproverPersona = isApproverRole(persona);
  const canSwitchCompany = authUser?.role === 'super_admin';
  const activeCompany = {
    ...COMPANY,
    ...(companies.find((c) => c.id === activeCompanyId) || companies[0] || {}),
  };

  const openModal = useCallback((active, data = null) => setModals({ active, data }), []);
  const closeModal = useCallback(() => setModals({ active: null, data: null }), []);

  const selectMenu = useCallback(
    (menuId, subId = '') => {
      if (menuId === 'onboarding' && persona === 'employee') return;
      if (persona === 'super_admin' && SUPER_ADMIN_HIDDEN_MENUS.has(menuId)) return;
      setActiveMenu(menuId);
      setActiveSub(subId);
    },
    [persona]
  );

  const switchPersona = useCallback(
    (nextPersona) => {
      const safePersona = sanitizeRole(nextPersona);
      if (!getAllowedRoles(authUser?.role).includes(safePersona)) return;
      setPersona(safePersona);
      setActiveSub('');
      if (safePersona === 'super_admin' && SUPER_ADMIN_HIDDEN_MENUS.has(activeMenu)) {
        setActiveMenu('home');
      } else if (safePersona === 'employee' && activeMenu === 'onboarding') {
        setActiveMenu('home');
      } else if (
        ['super_admin', 'hr_admin', 'manager'].includes(safePersona) &&
        activeMenu === 'role-workspace'
      ) {
        setActiveMenu('role-workspace');
      } else {
        setActiveMenu('home');
      }
      showToast(`Switched workspace view to ${safePersona.replace('_', ' ').toUpperCase()}`, 'info');
    },
    [activeMenu, authUser, showToast]
  );

  const openAccount = async (res) => {
    lockDatabase();
    closeModal();
    setAuthUser(res.user);
    setPersona(sanitizeRole(res.user.role || 'employee'));
    setActiveMenu('home');
    setActiveSub('');
    if (res.user.mustChangePassword) return res;
    await hydratePortal();
    showToast(`Welcome back, ${res.user.name}!`);
    return res;
  };

  const login = async (credentials) => openAccount(await hrmsApi.login(credentials));
  const demoLogin = async (role) => openAccount(await hrmsApi.demoLogin(role));
  const switchDemoAccount = (role) => demoLogin(role).catch((err) => showToast(err.message, 'info'));

  const register = async (form) => {
    const res = await hrmsApi.register(form);
    setAuthUser(res.user);
    setPersona(sanitizeRole(res.user.role || 'employee'));
    setActiveMenu('home');
    await hydratePortal();
    showToast(`Account created. Your employee code for login is ${res.user.employeeId}.`);
    return res;
  };

  const switchCompany = async (nextCompanyId) => {
    if (authUser?.role !== 'super_admin') {
      showToast('Only a Super Admin can switch between companies.', 'info');
      return;
    }
    if (!nextCompanyId || nextCompanyId === activeCompanyId || isSwitchingCompany) return;

    const prevCompanyId = activeCompanyId;
    setIsSwitchingCompany(true);
    setStoredActiveCompanyId(nextCompanyId);
    try {
      const data = await hrmsApi.getBootstrap(nextCompanyId);
      applyBootstrap(data);
      setActiveSub('');
      showToast(`Switched active company to ${data.activeCompany?.name || nextCompanyId}`);
    } catch (err) {
      setStoredActiveCompanyId(prevCompanyId);
      throw err;
    } finally {
      setIsSwitchingCompany(false);
    }
  };

  const createCompany = async (payload) => {
    const res = await hrmsApi.createCompany(payload);
    if (res.company) {
      setStoredActiveCompanyId(res.company.id);
      const fresh = await hrmsApi.getBootstrap(res.company.id);
      applyBootstrap(fresh);
      showToast(`Created and switched to company "${res.company.name}".`);
    }
    return res;
  };

  const updateCompany = async (id, patch) => {
    const res = await hrmsApi.updateCompany(id, patch);
    if (res.company) {
      setCompanies((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...res.company } : c))
      );
      showToast(`Updated company profile for "${res.company.name}".`);
    }
    return res;
  };

  const logout = () => {
    lockDatabase();
    clearAuthSession();
    setAuthUser(null);
    setCompanies([]);
    setActiveCompanyId('cmp-trusent');
    setActiveMenu('home');
    setActiveSub('');
    showToast('Signed out of HRMS Portal.', 'info');
  };

  const changePassword = async (payload) => {
    const res = await hrmsApi.changePassword(payload);
    setAuthUser(res.user);
    if (authUser?.mustChangePassword) await hydratePortal();
    showToast('Password updated. Other devices have been signed out.');
  };

  const updateUserRole = async (id, patch) => {
    const res = await hrmsApi.updateUserRole(id, patch);
    if (res.user) {
      setUsers((prev) => prev.map((u) => (u.id === id ? res.user : u)));
      showToast(`Updated role for ${res.user.name} -> ${res.user.role.toUpperCase()}`);
    }
  };

  const verifyMobileDevice = () => {
    setMobileVerified(true);
    showToast('Mobile App device verified via Digital ID QR scan! Mobile PDF downloads unlocked on device.');
  };

  const togglePunch = async (action) => {
    if (isPunching) return;
    setIsPunching(true);
    try {
      const place = await getDeviceLocation();
      const res = await hrmsApi.punchAttendance({ employeeId: currentEmployeeId, action, ...place });
      if (res.punchState) setPunchState(res.punchState);
      if (res.punchLogs) setPunchLogs(res.punchLogs);
      showToast(
        res.punchState?.isCheckedIn
          ? `Checked in at ${res.punchState.checkInTime} · ${res.punchLogs?.[0]?.location || 'Location saved'}`
          : `Checked out at ${res.punchState?.checkOutTime} · ${res.punchLogs?.[0]?.location || 'Location saved'}`
      );
    } catch (err) {
      showToast(err.message || 'Only one Punch In and one Punch Out are allowed per day.', 'info');
    } finally {
      setIsPunching(false);
    }
  };

  const proxyPunch = async (payload) => {
    const res = await hrmsApi.proxyAttendance({
      ...payload,
      actorId: currentEmployeeId,
      actorName: authUser?.name,
      actorRole: persona,
    });
    if (res?.teamPunches) {
      setTeamPunches(res.teamPunches);
    }
    if (res?.employee) {
      setEmployees((prev) => prev.map((e) => (e.id === res.employee.id ? { ...e, ...res.employee } : e)));
    }
    showToast(
      `Proxy ${payload.action || 'attendance'} recorded for ${res?.employee?.name || payload.employeeId}${
        payload.punchDate ? ` (${payload.punchDate})` : ''
      }.`
    );
    return res;
  };

  const saveAttendanceConfig = async (nextConfig) => {
    setAttendanceConfig(nextConfig);
    await hrmsApi.saveSetting('attendanceConfig', nextConfig);
    showToast(
      nextConfig.regularizationEnabled
        ? 'Attendance regularization policy saved & active.'
        : 'Attendance regularization DISABLED per company configuration.'
    );
  };

  const sendAttendanceCommand = async (command) => {
    const res = await hrmsApi.sendAttendanceCommand(command);
    if (res.attendanceConfig) {
      setAttendanceConfig(res.attendanceConfig);
      showToast(`Applied command: "${command}"`);
    }
  };

  const submitRegularization = async (payload) => {
    const res = await hrmsApi.submitRegularization({ ...payload, employeeId: currentEmployeeId });
    if (res.regularization) {
      setRegularizations((prev) => [res.regularization, ...prev]);
      showToast('Attendance regularization request submitted.');
    }
  };

  const updateRegularizationStatus = async (id, status) => {
    const res = await hrmsApi.updateRegularizationStatus(id, status);
    if (res.regularization) {
      setRegularizations((prev) => prev.map((r) => (r.id === id ? res.regularization : r)));
      showToast(`Regularization ${id} marked ${status}.`);
    }
  };

  const deleteRegularization = async (id) => {
    await hrmsApi.deleteRegularization(id);
    setRegularizations((prev) => prev.filter((r) => r.id !== id));
    showToast(`Regularization ${id} removed.`, 'info');
  };

  const applyLeave = async (payload) => {
    const res = await hrmsApi.applyLeave({ ...payload, employee: authUser?.name, employeeId: currentEmployeeId });
    if (res.leaveRequest) {
      setLeaveRequests((prev) => [res.leaveRequest, ...prev]);
      showToast(`Leave request ${res.leaveRequest.id} submitted to ${res.leaveRequest.approverChain}.`);
    }
  };

  const applyProxyLeave = async (payload) => {
    const res = await hrmsApi.applyProxyLeave(payload);
    if (res.leaveRequest) setLeaveRequests((prev) => [res.leaveRequest, ...prev]);
    if (res.updatedBalance) {
      setLeaveBalances((prev) => prev.map((b) => (b.id === res.updatedBalance.id ? res.updatedBalance : b)));
    }
    showToast(`Proxy leave logged for ${res.leaveRequest?.employee}.`);
  };

  const updateLeaveStatus = async (id, status) => {
    const res = await hrmsApi.updateLeaveStatus(id, status);
    if (res.leaveRequest) {
      setLeaveRequests((prev) => prev.map((r) => (r.id === id ? res.leaveRequest : r)));
    }
    if (res.updatedBalance) {
      setLeaveBalances((prev) => prev.map((b) => (b.id === res.updatedBalance.id ? res.updatedBalance : b)));
    }
    showToast(`Leave ${id} ${status}.`);
  };

  const withdrawLeave = async (id) => {
    const { leaveRequest } = await hrmsApi.withdrawLeave(id);
    setLeaveRequests((prev) => prev.map((r) => (r.id === id ? leaveRequest : r)));
    showToast(`Leave request ${id} withdrawn.`);
  };

  const createLeaveRule = async (rule) => {
    const res = await hrmsApi.createLeaveRule(rule);
    if (res.rule) {
      setLeaveRules((prev) => [res.rule, ...prev]);
      showToast(`Added leave rule: ${res.rule.leaveType} (${res.rule.labourCategory}).`);
    }
  };

  const updateLeaveRule = async (id, patch) => {
    const res = await hrmsApi.updateLeaveRule(id, patch);
    if (res.rule) {
      setLeaveRules((prev) => prev.map((r) => (r.id === id ? res.rule : r)));
      showToast(`Updated leave rule ${res.rule.leaveType}.`);
    }
  };

  const deleteLeaveRule = async (id) => {
    await hrmsApi.deleteLeaveRule(id);
    setLeaveRules((prev) => prev.filter((r) => r.id !== id));
    showToast('Leave rule deleted.', 'info');
  };

  const runAutoLapse = async (balanceId, maxAccumulation) => {
    const res = await hrmsApi.runAutoLapse(balanceId, maxAccumulation);
    if (res.balance) {
      setLeaveBalances((prev) => prev.map((b) => (b.id === balanceId ? res.balance : b)));
      showToast(`Auto-lapse check completed for ${res.balance.type}.`);
    }
  };

  const deleteLeaveRequest = async (id) => {
    await hrmsApi.deleteLeaveRequest(id);
    setLeaveRequests((prev) => prev.filter((r) => r.id !== id));
    showToast(`Leave record ${id} deleted by Admin.`, 'info');
  };

  const saveLeaveApprovalStages = async (stages) => {
    setLeaveApprovalStages(stages);
    await hrmsApi.saveSetting('leaveApprovalStages', stages);
    showToast('Admin Leave Approval stages updated & saved.');
  };

  const addHoliday = async (holiday) => {
    const res = await hrmsApi.addHoliday(holiday);
    if (res.holiday) {
      setHolidays((prev) => [res.holiday, ...prev]);
      showToast(`Added ${res.holiday.type} holiday: ${res.holiday.name} (${res.holiday.city}).`);
    }
  };

  const deleteHoliday = async (id) => {
    await hrmsApi.deleteHoliday(id);
    setHolidays((prev) => prev.filter((h) => h.id !== id));
    showToast('Holiday removed.', 'info');
  };

  const raiseHrRequest = async (payload) => {
    const res = await hrmsApi.raiseHrRequest(payload);
    if (res.hrRequest) {
      setHrRequests((prev) => [res.hrRequest, ...prev]);
      showToast(`HR Ticket ${res.hrRequest.id} submitted (${res.hrRequest.category}).`);
    }
  };

  const resolveHrRequest = async (id, status = 'Resolved') => {
    const res = await hrmsApi.resolveHrRequest(id, status);
    if (res.hrRequest) {
      setHrRequests((prev) => prev.map((r) => (r.id === id ? res.hrRequest : r)));
      showToast(`HR Ticket ${id} marked ${status}.`);
    }
  };

  const addReimbursement = async (payload) => {
    const res = await hrmsApi.addReimbursement(payload);
    if (res.reimbursement) {
      setReimbursements((prev) => [res.reimbursement, ...prev]);
      showToast(`Claim ${res.reimbursement.id} (${res.reimbursement.category}) submitted.`);
    }
  };

  const updateReimbursementStatus = async (id, status) => {
    const res = await hrmsApi.updateReimbursementStatus(id, status);
    if (res.reimbursement) {
      setReimbursements((prev) => prev.map((r) => (r.id === id ? res.reimbursement : r)));
      showToast(`Claim ${id} marked ${status}.`);
    }
  };

  const createOnboarding = async (payload) => {
    const res = await hrmsApi.createOnboarding(payload);
    if (res.record) {
      setOnboardingRecords((prev) => [res.record, ...prev]);
      showToast(`Onboarding initialized for ${res.record.employeeName}.`);
    }
  };

  const updateOnboarding = async (id, patch) => {
    const res = await hrmsApi.updateOnboarding(id, patch);
    if (res.record) {
      setOnboardingRecords((prev) => prev.map((r) => (r.id === id ? res.record : r)));
      showToast(`Onboarding ${res.record.id} updated (${res.record.status}).`);
    }
  };

  const deleteOnboarding = async (id) => {
    await hrmsApi.deleteOnboarding(id);
    setOnboardingRecords((prev) => prev.filter((r) => r.id !== id));
    showToast('Onboarding record removed.', 'info');
  };

  const createOffboarding = async (payload) => {
    const res = await hrmsApi.createOffboarding({
      ...payload,
      employeeId: payload.employeeId || currentEmployeeId,
      employeeName: payload.employeeName || authUser?.name,
    });
    if (res.request) {
      setOffboardingRequests((prev) => [res.request, ...prev]);
      showToast(`Resignation ${res.request.id} submitted to Level 1 Manager.`);
    }
  };

  const approveOffboarding = async (id, payload) => {
    const res = await hrmsApi.approveOffboarding(id, payload);
    if (res.request) {
      setOffboardingRequests((prev) => prev.map((r) => (r.id === id ? res.request : r)));
      showToast(`Resignation ${id} Level ${payload.level} ${payload.decision}.`);
    }
  };

  const toggleOffboardingChecklist = async (id, itemId) => {
    const res = await hrmsApi.toggleOffboardingChecklist(id, itemId);
    if (res.request) {
      setOffboardingRequests((prev) => prev.map((r) => (r.id === id ? res.request : r)));
    }
  };

  const addEmployee = async (payload) => {
    const res = await hrmsApi.addEmployee(payload);
    if (res.employee) {
      setEmployees((prev) => [...prev, res.employee]);
      showToast(`Added ${res.employee.name} (${res.employee.id}) to directory.`);
      if (res.temporaryPassword) {
        showTemporaryPassword(res.employee, res.temporaryPassword);
        const { users: latest } = await hrmsApi.listUsers();
        setUsers(latest);
      }
    }
    return res;
  };

  const updateEmployee = async (id, patch) => {
    const res = await hrmsApi.updateEmployee(id, patch);
    if (res.employee) {
      setEmployees((prev) => prev.map((e) => (e.id === id ? res.employee : e)));
      if (res.user) {
        setUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
      }
      showToast(`Updated ${res.employee.name} (${res.employee.id}).`);
    }
    return res;
  };

  const deleteEmployee = async (emp) => {
    const id = typeof emp === 'string' ? emp : emp?.id;
    if (!id) return;
    await hrmsApi.deleteEmployee(id);
    setEmployees((prev) =>
      prev
        .filter((e) => e.id !== id)
        .map((e) => (e.reportingManagerId === id ? { ...e, reportingManagerId: null } : e))
    );
    setUsers((prev) => prev.filter((u) => u.employeeId !== id));
    showToast(`Removed ${emp?.name || id} from company directory.`, 'info');
  };

  const showTemporaryPassword = (employee, temporaryPassword) =>
    openModal('temporaryPassword', { name: employee.name, employeeCode: employee.id, temporaryPassword });

  const replaceUser = (user) => setUsers((prev) => [...prev.filter((u) => u.id !== user.id), user]);

  const issueLogin = async (employee) => {
    const res = await hrmsApi.issueLogin(employee.id);
    replaceUser(res.user);
    showTemporaryPassword(employee, res.temporaryPassword);
  };

  const setLoginActive = async (employee, isActive) => {
    const res = await hrmsApi.setLoginActive(employee.id, isActive);
    replaceUser(res.user);
    showToast(isActive ? `${employee.name} can sign in again.` : `${employee.name} is signed out and blocked.`, 'info');
  };

  const verifyContactCode = async (code) => {
    const res = await hrmsApi.verifyContactCode(code);
    setVerifiedContact(res.verifiedContact);
  };

  const saveProfile = async (profileData) => {
    const res = await hrmsApi.saveProfile(currentEmployeeId, profileData);
    setProfile(res.profile || profileData);
    showToast('Profile details saved securely.');
  };

  const addAnnouncement = async (payload) => {
    const res = await hrmsApi.addAnnouncement(payload);
    if (res.announcement) {
      setAnnouncements((prev) => [res.announcement, ...prev]);
      showToast('Announcement published.');
    }
  };

  const deleteAnnouncement = async (id) => {
    await hrmsApi.deleteAnnouncement(id);
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    showToast('Announcement deleted.', 'info');
  };

  const addPolicy = async (payload) => {
    const res = await hrmsApi.addPolicy(payload);
    if (res.policy) {
      setPolicies((prev) => [res.policy, ...prev]);
      showToast(`Policy "${res.policy.title}" published.`);
    }
  };

  const updatePolicy = async (id, patch) => {
    const res = await hrmsApi.updatePolicy(id, patch);
    if (res.policy) {
      setPolicies((prev) => prev.map((p) => (p.id === id ? res.policy : p)));
      showToast(`Policy "${res.policy.title}" updated.`);
    }
  };

  const uploadPolicyPdf = async (id, pdfName) => {
    const res = await hrmsApi.uploadPolicyPdf(id, pdfName);
    if (res.policy) {
      setPolicies((prev) => prev.map((p) => (p.id === id ? res.policy : p)));
      showToast(`Attached view-only PDF "${pdfName}".`);
    }
  };

  const acknowledgePolicy = async (id, confirmed = true) => {
    const res = await hrmsApi.acknowledgePolicy(id, currentEmployeeId, confirmed);
    if (res.policy) {
      setPolicies((prev) => prev.map((p) => (p.id === id ? res.policy : p)));
      showToast(`Verified: you confirmed reading "${res.policy.title}".`);
    }
  };

  const deletePolicy = async (id) => {
    await hrmsApi.deletePolicy(id);
    setPolicies((prev) => prev.filter((p) => p.id !== id));
    showToast('Policy removed.', 'info');
  };

  const markAllNotificationsRead = async () => {
    const res = await hrmsApi.markAllNotificationsRead();
    if (res.notifications) setNotifications(res.notifications);
    showToast('All notifications marked read.', 'info');
  };

  const wishCelebration = (id) => {
    setCelebrations((prev) => prev.map((c) => (c.id === id ? { ...c, wished: true } : c)));
    showToast('Warm birthday / anniversary wishes sent!');
  };

  const resetPortalData = async () => {
    const fresh = await hrmsApi.resetDemoDatabase();
    applyBootstrap(fresh);
    showToast('Database & workspace restored cleanly to defaults.', 'info');
  };

  // Shows the server's reason when an action is refused.
  const safe = (action) => async (...args) => {
    try {
      return await action(...args);
    } catch (err) {
      showToast(err.message || 'Could not save. Please try again.', 'info');
      return undefined;
    }
  };

  // A Super Admin looks and edits, but never approves: without these actions the pages show no approval buttons.
  const decide = (action) => (authUser?.role === 'super_admin' ? undefined : safe(action));

  // In the Employee view, admins and managers also see only their own records.
  const inView = (records) =>
    persona === 'employee' && dbMode === 'server' ? records.filter((r) => r.employeeId === currentEmployeeId) : records;

  return {
    authUser,
    isHydrating,
    dbMode,
    dbStatus,
    persona,
    isAdminPersona,
    isApproverPersona,
    currentEmployeeId,
    companies,
    activeCompany,
    activeCompanyId,
    canSwitchCompany,
    isSwitchingCompany,
    switchCompany: safe(switchCompany),
    createCompany: safe(createCompany),
    updateCompany: safe(updateCompany),
    activeMenu,
    activeSub,
    selectMenu,
    switchPersona,
    login,
    register,
    logout,
    changePassword,
    users,
    updateUserRole: safe(updateUserRole),
    employees,
    addEmployee: safe(addEmployee),
    updateEmployee: safe(updateEmployee),
    deleteEmployee: safe(deleteEmployee),
    profile,
    verifiedContact,
    sendContactCode: hrmsApi.sendContactCode,
    verifyContactCode,
    demoMode,
    demoLogin,
    switchDemoAccount,
    issueLogin: safe(issueLogin),
    setLoginActive: safe(setLoginActive),
    saveProfile: safe(saveProfile),
    mobileVerified,
    verifyMobileDevice,
    punchState,
    punchLogs,
    teamPunches,
    isPunching,
    togglePunch,
    proxyPunch: decide(proxyPunch),
    attendanceConfig,
    saveAttendanceConfig: safe(saveAttendanceConfig),
    sendAttendanceCommand: safe(sendAttendanceCommand),
    regularizations: inView(regularizations),
    submitRegularization: safe(submitRegularization),
    updateRegularizationStatus: decide(updateRegularizationStatus),
    deleteRegularization: safe(deleteRegularization),
    leaveBalances,
    leaveRules,
    leaveApprovalStages,
    saveLeaveApprovalStages: safe(saveLeaveApprovalStages),
    createLeaveRule: safe(createLeaveRule),
    updateLeaveRule: safe(updateLeaveRule),
    deleteLeaveRule: safe(deleteLeaveRule),
    runAutoLapse: safe(runAutoLapse),
    holidays: sortedHolidays,
    addHoliday: safe(addHoliday),
    deleteHoliday: safe(deleteHoliday),
    leaveRequests: inView(leaveRequests),
    applyLeave: safe(applyLeave),
    applyProxyLeave: decide(applyProxyLeave),
    updateLeaveStatus: decide(updateLeaveStatus),
    withdrawLeave: safe(withdrawLeave),
    deleteLeaveRequest: safe(deleteLeaveRequest),
    hrRequests: inView(hrRequests),
    raiseHrRequest: safe(raiseHrRequest),
    resolveHrRequest: decide(resolveHrRequest),
    reimbursements: inView(reimbursements),
    addReimbursement: safe(addReimbursement),
    updateReimbursementStatus: decide(updateReimbursementStatus),
    onboardingRecords,
    createOnboarding: safe(createOnboarding),
    updateOnboarding: safe(updateOnboarding),
    deleteOnboarding: safe(deleteOnboarding),
    offboardingRequests: inView(offboardingRequests),
    createOffboarding: safe(createOffboarding),
    approveOffboarding: decide(approveOffboarding),
    toggleOffboardingChecklist: safe(toggleOffboardingChecklist),
    announcements,
    addAnnouncement: safe(addAnnouncement),
    deleteAnnouncement: safe(deleteAnnouncement),
    policies,
    addPolicy: safe(addPolicy),
    updatePolicy: safe(updatePolicy),
    uploadPolicyPdf: safe(uploadPolicyPdf),
    acknowledgePolicy: safe(acknowledgePolicy),
    deletePolicy: safe(deletePolicy),
    notifications,
    markAllNotificationsRead: safe(markAllNotificationsRead),
    celebrations,
    wishCelebration,
    salaryMode,
    setSalaryMode,
    toast,
    showToast,
    modals,
    openModal,
    closeModal,
    resetPortalData: safe(resetPortalData),
  };
}
