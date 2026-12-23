import { useCallback, useEffect, useState } from 'react';
import { clearAuthSession, getAuthToken, getStoredUser, hrmsApi } from '../api/hrmsApi';
import { DEMO_USERS, isAdminRole, isApproverRole } from '../data/demoAccounts';
import {
  ANNOUNCEMENTS,
  CELEBRATIONS,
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

  const [persona, setPersona] = useState(() => getStoredUser()?.role || 'employee');
  const [activeMenu, setActiveMenu] = useState(() => {
    const role = getStoredUser()?.role || 'employee';
    return role === 'employee' ? 'home' : 'home';
  });
  const [activeSub, setActiveSub] = useState('');

  const [users, setUsers] = useState(Object.values(DEMO_USERS));
  const [employees, setEmployees] = useState(TEAM_DIRECTORY);
  const [profiles, setProfiles] = useState({});
  const [mobileVerified, setMobileVerified] = useState(false);

  const [punchState, setPunchState] = useState({
    isCheckedIn: true,
    checkInTime: '09:15 AM',
    checkOutTime: null,
    totalHours: '06h 14m',
    lastPunchOut: '06:31 PM (Yesterday)',
  });
  const [punchLogs, setPunchLogs] = useState([
    { id: 1, employeeId: 'EMP1001', action: 'Check-In', time: '09:15 AM', location: 'Gurugram Office' },
  ]);
  const [attendanceConfig, setAttendanceConfig] = useState(DEFAULT_ATTENDANCE_CONFIG);
  const [regularizations, setRegularizations] = useState(INITIAL_REGULARIZATIONS);

  const [leaveBalances, setLeaveBalances] = useState(LEAVE_BALANCES);
  const [leaveRules, setLeaveRules] = useState(INITIAL_LEAVE_RULES);
  const [leaveApprovalStages, setLeaveApprovalStages] = useState([
    { id: 'stg-1', level: 1, role: 'Reporting Manager', rule: 'Mandatory first-level approval for all leaves' },
    { id: 'stg-2', level: 2, role: 'HR Admin', rule: 'Mandatory second-level approval for Earned / 3+ Day leaves' },
  ]);
  const [holidays, setHolidays] = useState(SEED_HOLIDAYS);
  const [leaveRequests, setLeaveRequests] = useState(INITIAL_LEAVE_REQUESTS);
  const [hrRequests, setHrRequests] = useState(INITIAL_HR_REQUESTS);
  const [reimbursements, setReimbursements] = useState(INITIAL_REIMBURSEMENTS);
  const [onboardingRecords, setOnboardingRecords] = useState(INITIAL_ONBOARDING_RECORDS);
  const [offboardingRequests, setOffboardingRequests] = useState(INITIAL_OFFBOARDING_REQUESTS);

  const [announcements, setAnnouncements] = useState(ANNOUNCEMENTS);
  const [policies, setPolicies] = useState(INITIAL_POLICIES);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [celebrations, setCelebrations] = useState(CELEBRATIONS);
  const [salaryMode, setSalaryMode] = useState(false);

  const [toast, setToast] = useState(null);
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
    if (Array.isArray(data.users) && data.users.length) setUsers(data.users);
    if (Array.isArray(data.employees)) setEmployees(data.employees);
    if (data.profiles) setProfiles(data.profiles);
    if (data.punchState) setPunchState(data.punchState);
    if (Array.isArray(data.punchLogs)) setPunchLogs(data.punchLogs);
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
      setPersona(data.user.role || 'employee');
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
      }
    } finally {
      setIsHydrating(false);
    }
  }, [applyBootstrap]);

  useEffect(() => {
    if (authUser && getAuthToken()) {
      hydratePortal();
    } else {
      setIsHydrating(false);
    }
  }, [hydratePortal]);

  const currentEmployeeId = authUser?.employeeId || DEMO_USERS[persona]?.employeeId || 'EMP1001';
  const isAdminPersona = isAdminRole(persona);
  const isApproverPersona = isApproverRole(persona);

  const openModal = useCallback((active, data = null) => setModals({ active, data }), []);
  const closeModal = useCallback(() => setModals({ active: null, data: null }), []);

  const selectMenu = useCallback((menuId, subId = '') => {
    setActiveMenu(menuId);
    setActiveSub(subId);
  }, []);

  const switchPersona = useCallback(
    (nextPersona) => {
      setPersona(nextPersona);
      setActiveSub('');
      if (['super_admin', 'admin', 'ops_admin', 'hr_admin', 'manager'].includes(nextPersona) && activeMenu === 'role-workspace') {
        setActiveMenu('role-workspace');
      } else {
        setActiveMenu('home');
      }
      showToast(`Switched workspace view to ${nextPersona.replace('_', ' ').toUpperCase()}`, 'info');
    },
    [activeMenu, showToast]
  );

  const login = async (credentials) => {
    const res = await hrmsApi.login(credentials);
    setAuthUser(res.user);
    setPersona(res.user.role || 'employee');
    setActiveMenu('home');
    setActiveSub('');
    await hydratePortal();
    showToast(`Welcome back, ${res.user.name}!`);
    return res;
  };

  const ssoLogin = async (ssoPayload) => {
    const res = await hrmsApi.ssoLogin(ssoPayload);
    setAuthUser(res.user);
    setPersona(res.user.role || 'employee');
    setActiveMenu('home');
    setActiveSub('');
    await hydratePortal();
    showToast(`Signed in via ${res.provider || 'Corporate SSO'} as ${res.user.name}!`);
    return res;
  };

  const register = async (form) => {
    const res = await hrmsApi.register(form);
    setAuthUser(res.user);
    setPersona(res.user.role || 'employee');
    setActiveMenu('home');
    await hydratePortal();
    showToast(`Account created for ${res.user.name}.`);
    return res;
  };

  const logout = () => {
    clearAuthSession();
    setAuthUser(null);
    setActiveMenu('home');
    setActiveSub('');
    showToast('Signed out of Trusent HRMS Portal.', 'info');
  };

  const changePassword = async (payload) => {
    await hrmsApi.changePassword(payload);
    showToast('Password updated securely.');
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

  const togglePunch = async (location = 'Gurugram Office') => {
    const res = await hrmsApi.punchAttendance({ employeeId: currentEmployeeId, location });
    if (res.punchState) setPunchState(res.punchState);
    if (res.punchLogs) setPunchLogs(res.punchLogs);
    showToast(res.punchState?.isCheckedIn ? `Checked in at ${res.punchState.checkInTime}` : `Checked out at ${res.punchState?.checkOutTime}`);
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
    const res = await hrmsApi.applyLeave({ ...payload, employee: payload.employee || authUser?.name || 'Ayush Kumar Jena' });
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
    showToast(`Proxy leave logged for ${payload.reporteeName}.`);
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
      employeeName: payload.employeeName || authUser?.name || 'Ayush Kumar Jena',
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
    }
  };

  const saveProfile = async (personaKey, profileData) => {
    const res = await hrmsApi.saveProfile(personaKey, currentEmployeeId, profileData);
    setProfiles((prev) => ({ ...prev, [personaKey]: res.profile || profileData }));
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

  const acknowledgePolicy = async (id) => {
    const res = await hrmsApi.acknowledgePolicy(id, currentEmployeeId);
    if (res.policy) {
      setPolicies((prev) => prev.map((p) => (p.id === id ? res.policy : p)));
      showToast(`Policy "${res.policy.title}" acknowledged.`);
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

  return {
    authUser,
    isHydrating,
    dbMode,
    dbStatus,
    persona,
    isAdminPersona,
    isApproverPersona,
    currentEmployeeId,
    activeMenu,
    activeSub,
    selectMenu,
    switchPersona,
    login,
    ssoLogin,
    register,
    logout,
    changePassword,
    users,
    updateUserRole,
    employees,
    addEmployee,
    profiles,
    saveProfile,
    mobileVerified,
    verifyMobileDevice,
    punchState,
    punchLogs,
    togglePunch,
    attendanceConfig,
    saveAttendanceConfig,
    sendAttendanceCommand,
    regularizations,
    submitRegularization,
    updateRegularizationStatus,
    deleteRegularization,
    leaveBalances,
    leaveRules,
    leaveApprovalStages,
    saveLeaveApprovalStages,
    createLeaveRule,
    updateLeaveRule,
    deleteLeaveRule,
    runAutoLapse,
    holidays,
    addHoliday,
    deleteHoliday,
    leaveRequests,
    applyLeave,
    applyProxyLeave,
    updateLeaveStatus,
    deleteLeaveRequest,
    hrRequests,
    raiseHrRequest,
    resolveHrRequest,
    reimbursements,
    addReimbursement,
    updateReimbursementStatus,
    onboardingRecords,
    createOnboarding,
    updateOnboarding,
    deleteOnboarding,
    offboardingRequests,
    createOffboarding,
    approveOffboarding,
    toggleOffboardingChecklist,
    announcements,
    addAnnouncement,
    deleteAnnouncement,
    policies,
    addPolicy,
    updatePolicy,
    uploadPolicyPdf,
    acknowledgePolicy,
    deletePolicy,
    notifications,
    markAllNotificationsRead,
    celebrations,
    wishCelebration,
    salaryMode,
    setSalaryMode,
    toast,
    showToast,
    modals,
    openModal,
    closeModal,
    resetPortalData,
  };
}
