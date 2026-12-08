import { useEffect, useMemo, useState } from 'react';
import {
  PERSONAS,
  INITIAL_EMPLOYEES,
  INITIAL_LEAVE_BALANCES,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_HR_REQUESTS,
  INITIAL_REIMBURSEMENTS,
  INITIAL_NOTIFICATIONS,
  ANNOUNCEMENTS,
  COMPANY_POLICIES,
} from '../data/mockHrmsData';
import {
  OFFLINE_DEMO_USERS,
  DEFAULT_PUNCH_STATE,
  DEFAULT_NOTIFICATION_PREFS,
} from '../data/demoAccounts';
import {
  hrmsApi,
  getAuthToken,
  setAuthToken,
  loadLocalCache,
  saveLocalCache,
  loadOfflineUser,
  saveOfflineUser,
} from '../api/hrmsApi';

export function useHrmsPortal() {
  const initialCache = useMemo(() => loadLocalCache(), []);

  const [personaKey, setPersonaKey] = useState('employee');
  const [profileOverrides, setProfileOverrides] = useState(
    initialCache?.profileOverrides || { employee: {}, admin: {} }
  );
  const [employees, setEmployees] = useState(initialCache?.employees || INITIAL_EMPLOYEES);
  const [announcements, setAnnouncements] = useState(initialCache?.announcements || ANNOUNCEMENTS);
  const [policies, setPolicies] = useState(initialCache?.policies || COMPANY_POLICIES);
  const [payrollReleased, setPayrollReleased] = useState(
    Boolean(initialCache?.payrollReleased)
  );

  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [punchState, setPunchState] = useState(initialCache?.punchState || DEFAULT_PUNCH_STATE);
  const [attendanceRegularizations, setAttendanceRegularizations] = useState(
    initialCache?.attendanceRegularizations || []
  );

  const [leaveBalances, setLeaveBalances] = useState(
    initialCache?.leaveBalances || INITIAL_LEAVE_BALANCES
  );
  const [leaveRequests, setLeaveRequests] = useState(
    initialCache?.leaveRequests || INITIAL_LEAVE_REQUESTS
  );
  const [hrRequests, setHrRequests] = useState(initialCache?.hrRequests || INITIAL_HR_REQUESTS);
  const [reimbursements, setReimbursements] = useState(
    initialCache?.reimbursements || INITIAL_REIMBURSEMENTS
  );
  const [notifications, setNotifications] = useState(
    initialCache?.notifications || INITIAL_NOTIFICATIONS
  );
  const [wishedIds, setWishedIds] = useState(initialCache?.wishedIds || []);
  const [taxRegime, setTaxRegime] = useState(
    initialCache?.taxRegime || 'New Tax Regime (Default)'
  );
  const [notificationPrefs, setNotificationPrefs] = useState(
    initialCache?.notificationPrefs || DEFAULT_NOTIFICATION_PREFS
  );

  const [dbStatus, setDbStatus] = useState({
    configured: false,
    connected: false,
    checked: false,
  });
  const [dbChecked, setDbChecked] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [searchOpen, setSearchOpen] = useState(false);
  const [applyLeaveOpen, setApplyLeaveOpen] = useState(false);
  const [raiseRequestOpen, setRaiseRequestOpen] = useState(false);
  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const [addEmployeeOpen, setAddEmployeeOpen] = useState(false);
  const [postAnnouncementOpen, setPostAnnouncementOpen] = useState(false);
  const [policyEditorOpen, setPolicyEditorOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [activePayslip, setActivePayslip] = useState(null);
  const [activePolicy, setActivePolicy] = useState(null);
  const [activePolicyAck, setActivePolicyAck] = useState(null);
  const [activeDoc, setActiveDoc] = useState(null);
  const [toast, setToast] = useState(null);

  const persona = useMemo(() => {
    const base = PERSONAS[personaKey];
    const overrides = profileOverrides[personaKey] || {};
    if (!authUser) {
      return { ...base, ...overrides };
    }

    const isPrimaryDemo =
      authUser.employeeId === 'EMP1001' || authUser.employeeId === 'ADMIN';
    const identityFields = isPrimaryDemo
      ? {
          roleMode: personaKey === 'admin' ? 'Admin' : 'Employee',
        }
      : {
          id: authUser.employeeId,
          name: authUser.name,
          firstName: authUser.name.split(' ')[0] || authUser.name,
          initials: authUser.name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0].toUpperCase())
            .join(''),
          email: authUser.email,
          designation: authUser.designation,
          department: authUser.department,
          roleMode: authUser.role === 'admin' ? 'Admin' : 'Employee',
          avatarUrl: null,
          avatarCutoutUrl: null,
          avatarBodyUrl: null,
          avatarHandUrl: null,
          avatarCuffUrl: null,
        };

    return {
      ...base,
      ...identityFields,
      ...overrides,
    };
  }, [personaKey, profileOverrides, authUser]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const applyBootstrapData = (data) => {
    if (!data) return;
    if (Array.isArray(data.employees)) setEmployees(data.employees);
    if (data.profileOverrides) setProfileOverrides(data.profileOverrides);
    if (data.punchState) setPunchState(data.punchState);
    if (Array.isArray(data.attendanceRegularizations)) {
      setAttendanceRegularizations(data.attendanceRegularizations);
    }
    if (Array.isArray(data.leaveBalances)) setLeaveBalances(data.leaveBalances);
    if (Array.isArray(data.leaveRequests)) setLeaveRequests(data.leaveRequests);
    if (Array.isArray(data.hrRequests)) setHrRequests(data.hrRequests);
    if (Array.isArray(data.reimbursements)) setReimbursements(data.reimbursements);
    if (Array.isArray(data.announcements)) setAnnouncements(data.announcements);
    if (Array.isArray(data.policies)) setPolicies(data.policies);
    if (Array.isArray(data.notifications)) setNotifications(data.notifications);
    if (typeof data.payrollReleased === 'boolean') setPayrollReleased(data.payrollReleased);
    if (Array.isArray(data.wishedIds)) setWishedIds(data.wishedIds);
    if (data.taxRegime) setTaxRegime(data.taxRegime);
    if (data.notificationPrefs) setNotificationPrefs(data.notificationPrefs);
  };

  const syncWithDatabase = async (silent = true, hasSession = Boolean(authUser)) => {
    try {
      const health = await hrmsApi.getHealth();
      setDbStatus({ ...health, checked: true });
      if (health.connected && hasSession) {
        const data = await hrmsApi.getBootstrap();
        applyBootstrapData(data);
        if (!silent) {
          showToast(`Synced with ${health.provider || 'Database'} (${health.host})`);
        }
      } else if (!health.connected && !silent) {
        showToast(health.error || health.message || 'Database connection unavailable');
      }
    } catch {
      setDbStatus({
        configured: false,
        connected: false,
        checked: true,
        message: 'Backend API server offline — local browser persistence active.',
      });
      if (!silent) {
        showToast('Backend server is offline — using local browser storage');
      }
    } finally {
      setDbChecked(true);
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        const health = await hrmsApi.getHealth();
        if (cancelled) return;
        setDbStatus({ ...health, checked: true });

        const token = getAuthToken();
        if (health.connected && token) {
          try {
            const meRes = await hrmsApi.getMe();
            if (cancelled) return;
            const user = meRes.user;
            setAuthUser(user);
            setPersonaKey(user.role === 'admin' ? 'admin' : 'employee');
            const data = await hrmsApi.getBootstrap();
            if (!cancelled) applyBootstrapData(data);
          } catch {
            setAuthToken('');
            setAuthUser(null);
          }
        }
      } catch {
        if (cancelled) return;
        setDbStatus({
          configured: false,
          connected: false,
          checked: true,
          message: 'Backend API server offline — local browser persistence active.',
        });
        const cachedUser = loadOfflineUser();
        if (cachedUser) {
          setAuthUser(cachedUser);
          setPersonaKey(cachedUser.role === 'admin' ? 'admin' : 'employee');
        }
      } finally {
        if (!cancelled) {
          setDbChecked(true);
          setAuthChecking(false);
        }
      }
    }
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!dbChecked || dbStatus.connected) return;
    saveLocalCache({
      profileOverrides,
      employees,
      announcements,
      policies,
      payrollReleased,
      punchState,
      attendanceRegularizations,
      leaveBalances,
      leaveRequests,
      hrRequests,
      reimbursements,
      notifications,
      wishedIds,
      taxRegime,
      notificationPrefs,
    });
  }, [
    dbChecked,
    dbStatus.connected,
    profileOverrides,
    employees,
    announcements,
    policies,
    payrollReleased,
    punchState,
    attendanceRegularizations,
    leaveBalances,
    leaveRequests,
    hrRequests,
    reimbursements,
    notifications,
    wishedIds,
    taxRegime,
    notificationPrefs,
  ]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogin = async ({ identifier, password }) => {
    const cleanId = String(identifier || '').trim();
    try {
      const res = await hrmsApi.login({ identifier: cleanId, password });
      setAuthToken(res.token);
      saveOfflineUser(null);
      setAuthUser(res.user);
      setPersonaKey(res.user.role === 'admin' ? 'admin' : 'employee');
      setActivePage('dashboard');
      await syncWithDatabase(true, true);
      showToast(`Welcome back, ${res.user.name}!`);
    } catch (err) {
      if (err.status === 401 || err.status === 400 || err.status === 403) {
        throw err;
      }
      const match = OFFLINE_DEMO_USERS.find(
        (u) =>
          (u.email.toLowerCase() === cleanId.toLowerCase() ||
            u.employeeId.toUpperCase() === cleanId.toUpperCase()) &&
          u.password === password
      );
      if (!match) {
        throw new Error('Backend offline — use demo account credentials or start server with npm run dev.');
      }
      const { password: _pw, ...safeUser } = match;
      saveOfflineUser(safeUser);
      setAuthUser(safeUser);
      setPersonaKey(safeUser.role === 'admin' ? 'admin' : 'employee');
      setActivePage('dashboard');
      showToast(`Signed in locally as ${safeUser.name}`);
    }
  };

  const handleRegister = async ({ name, email, department, designation, password }) => {
    try {
      const res = await hrmsApi.register({ name, email, department, designation, password });
      setAuthToken(res.token);
      saveOfflineUser(null);
      setAuthUser(res.user);
      setPersonaKey('employee');
      setActivePage('dashboard');
      await syncWithDatabase(true, true);
      showToast(`Account created! Welcome, ${res.user.name}`);
    } catch (err) {
      if (err.status && err.status < 500) {
        throw err;
      }
      const nextId = `EMP${1001 + employees.length}`;
      const offlineUser = {
        id: `usr-${Date.now()}`,
        employeeId: nextId,
        email: email.trim().toLowerCase(),
        name: name.trim(),
        role: 'employee',
        designation: designation.trim(),
        department: department.trim(),
      };
      setEmployees((prev) => [
        ...prev,
        {
          id: nextId,
          name: offlineUser.name,
          designation: offlineUser.designation,
          department: offlineUser.department,
          location: 'Gurugram Office',
          email: offlineUser.email,
          status: 'Present',
          checkIn: '09:30 AM',
          salaryMonthly: 70000,
        },
      ]);
      saveOfflineUser(offlineUser);
      setAuthUser(offlineUser);
      setPersonaKey('employee');
      setActivePage('dashboard');
      showToast(`Created local account for ${offlineUser.name}`);
    }
  };

  const handleLogout = async () => {
    try {
      if (dbStatus.connected && getAuthToken()) {
        await hrmsApi.logout();
      }
    } catch {
      // Stateless logout
    }
    setAuthToken('');
    saveOfflineUser(null);
    setAuthUser(null);
    setPersonaKey('employee');
    setActivePage('dashboard');
    setSearchOpen(false);
    showToast('Signed out of HRMS Portal');
  };

  const handleChangePassword = async (currentPassword, newPassword) => {
    if (!dbStatus.connected) {
      showToast('Password updates require the backend API server');
      return;
    }
    try {
      await hrmsApi.changePassword({ currentPassword, newPassword });
      showToast('Password updated successfully');
    } catch (err) {
      showToast(err.message || 'Could not update password');
    }
  };

  const handleSwitchPersona = (nextKey) => {
    if (nextKey === 'admin' && authUser?.role !== 'admin') {
      showToast('Sign in with an HR Admin account to access Admin Controls');
      return;
    }
    setPersonaKey(nextKey);
    if (nextKey === 'employee' && activePage.startsWith('admin-')) {
      setActivePage('dashboard');
    } else if (nextKey === 'admin' && ['punch', 'digital-id', 'tax', 'documents'].includes(activePage)) {
      setActivePage('dashboard');
    }
    showToast(`Switched to ${nextKey === 'admin' ? 'Admin Control View' : 'Employee Self-Service View'}`);
  };

  const handlePunchIn = async () => {
    const nowStr = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    setPunchState((prev) => ({
      ...prev,
      isCheckedIn: true,
      checkInTime: nowStr,
      checkOutTime: null,
      totalHours: '00h 01m',
    }));
    showToast(`Punched In at ${nowStr} (${persona.workLocation})`);
    if (dbStatus.connected) {
      try {
        const updated = await hrmsApi.punchAttendance({
          employeeId: persona.id,
          action: 'IN',
          eventTime: nowStr,
          workLocation: persona.workLocation,
        });
        setPunchState(updated);
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handlePunchOut = async () => {
    const nowStr = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    setPunchState((prev) => ({
      ...prev,
      isCheckedIn: false,
      checkOutTime: nowStr,
      lastPunchOut: `${nowStr} (Today)`,
    }));
    showToast(`Punched Out at ${nowStr}`);
    if (dbStatus.connected) {
      try {
        const updated = await hrmsApi.punchAttendance({
          employeeId: persona.id,
          action: 'OUT',
          eventTime: nowStr,
          workLocation: persona.workLocation,
        });
        setPunchState(updated);
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleSubmitRegularization = async (entry) => {
    setAttendanceRegularizations((prev) => [entry, ...prev]);
    showToast(`${entry.modeLabel} regularization submitted: ${entry.summary}`);
    if (dbStatus.connected) {
      try {
        const saved = await hrmsApi.submitRegularization(entry);
        setAttendanceRegularizations((prev) => prev.map((r) => (r.id === entry.id ? saved : r)));
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleWithdrawRegularization = async (item) => {
    setAttendanceRegularizations((prev) => prev.filter((r) => r.id !== item.id));
    showToast(`Withdrew ${item.modeLabel.toLowerCase()} regularization request`);
    if (dbStatus.connected) {
      try {
        await hrmsApi.deleteRegularization(item.id);
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleApplyLeave = async ({ type, from, to, days, reason }) => {
    if (dbStatus.connected) {
      try {
        const saved = await hrmsApi.applyLeave({
          employee: persona.name,
          type,
          from,
          to,
          days,
          reason,
        });
        setLeaveRequests((prev) => [saved, ...prev]);
        showToast(`Leave request ${saved.id} submitted (${days} day${days > 1 ? 's' : ''})`);
        return;
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
    const newReq = {
      id: `LR-${1043 + leaveRequests.length}`,
      employee: persona.name,
      type,
      from,
      to,
      days,
      reason,
      status: 'Pending',
      appliedOn: '01 Dec 2026',
    };
    setLeaveRequests((prev) => [newReq, ...prev]);
    showToast(`Leave request ${newReq.id} submitted (${days} day${days > 1 ? 's' : ''})`);
  };

  const handleUpdateLeaveStatus = async (id, status) => {
    const target = leaveRequests.find((r) => r.id === id);
    setLeaveRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    if (status === 'Approved' && target && target.status !== 'Approved') {
      setLeaveBalances((prev) =>
        prev.map((b) =>
          b.type === target.type ? { ...b, used: Math.min(b.total, b.used + target.days) } : b
        )
      );
    }
    showToast(`Leave ${id} marked as ${status}`);
    if (dbStatus.connected) {
      try {
        const res = await hrmsApi.updateLeaveStatus(id, status);
        if (res.request) {
          setLeaveRequests((prev) => prev.map((r) => (r.id === id ? res.request : r)));
        }
        if (Array.isArray(res.leaveBalances)) {
          setLeaveBalances(res.leaveBalances);
        }
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleRaiseRequest = async ({ category, subject, priority }) => {
    if (dbStatus.connected) {
      try {
        const saved = await hrmsApi.raiseHrRequest({ category, subject, priority });
        setHrRequests((prev) => [saved, ...prev]);
        showToast(`HR Request ${saved.id} submitted`);
        return;
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
    const newReq = {
      id: `REQ-${409 + hrRequests.length}`,
      category,
      subject,
      priority,
      status: 'Awaiting Approval',
      createdAt: '01 Dec 2026',
    };
    setHrRequests((prev) => [newReq, ...prev]);
    showToast(`HR Request ${newReq.id} submitted`);
  };

  const handleResolveHrRequest = async (id) => {
    setHrRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'Resolved' } : r)));
    showToast(`Ticket ${id} marked as Resolved`);
    if (dbStatus.connected) {
      try {
        await hrmsApi.resolveHrRequest(id);
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleAddReimbursement = async ({ title, amount, category }) => {
    if (dbStatus.connected) {
      try {
        const saved = await hrmsApi.addReimbursement({ title, amount, category });
        setReimbursements((prev) => [saved, ...prev]);
        showToast(`Expense claim ${saved.id} submitted for ₹ ${amount.toLocaleString('en-IN')}`);
        return;
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
    const item = {
      id: `RMB-${215 + reimbursements.length}`,
      title,
      amount,
      category,
      date: '01 Dec 2026',
      status: 'Pending',
    };
    setReimbursements((prev) => [item, ...prev]);
    showToast(`Expense claim ${item.id} submitted for ₹ ${amount.toLocaleString('en-IN')}`);
  };

  const handleUpdateReimbursementStatus = async (id, status) => {
    setReimbursements((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    showToast(`Expense claim ${id} marked as ${status}`);
    if (dbStatus.connected) {
      try {
        await hrmsApi.updateReimbursementStatus(id, status);
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleAddEmployee = async ({ name, designation, department, email, salaryMonthly }) => {
    if (dbStatus.connected) {
      try {
        const saved = await hrmsApi.addEmployee({
          name,
          designation,
          department,
          email,
          salaryMonthly,
        });
        setEmployees((prev) => [...prev, saved]);
        showToast(`Added ${saved.name} (${saved.id}) to Employee Directory`);
        return;
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
    const emp = {
      id: `EMP${1001 + employees.length}`,
      name,
      designation,
      department,
      location: 'Gurugram Office',
      email,
      status: 'Present',
      checkIn: '09:30 AM',
      salaryMonthly,
    };
    setEmployees((prev) => [...prev, emp]);
    showToast(`Added ${name} (${emp.id}) to Employee Directory`);
  };

  const handlePostAnnouncement = async ({ title, tag, body }) => {
    if (dbStatus.connected) {
      try {
        const res = await hrmsApi.postAnnouncement({ title, tag, body });
        if (res.announcement) setAnnouncements((prev) => [res.announcement, ...prev]);
        if (res.notification) setNotifications((prev) => [res.notification, ...prev]);
        showToast(`Published announcement: ${title}`);
        return;
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
    const ann = {
      id: `ann-${Date.now()}`,
      title,
      tag,
      body,
      date: '01 Dec 2026',
    };
    setAnnouncements((prev) => [ann, ...prev]);
    setNotifications((prev) => [
      { id: `n-${Date.now()}`, title: `Announcement: ${title}`, time: 'Just now', unread: true },
      ...prev,
    ]);
    showToast(`Published announcement: ${title}`);
  };

  const handleReleasePayroll = async () => {
    setPayrollReleased(true);
    showToast('November 2026 payroll batch approved and released!');
    if (dbStatus.connected) {
      try {
        await hrmsApi.saveSetting('payrollReleased', { released: true });
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleSaveProfile = async (fields) => {
    setProfileOverrides((prev) => ({
      ...prev,
      [personaKey]: { ...(prev[personaKey] || {}), ...fields },
    }));
    if (dbStatus.connected) {
      try {
        await hrmsApi.saveProfile(personaKey, fields);
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleSendWish = async (cel) => {
    const nextIds = wishedIds.includes(cel.id) ? wishedIds : [...wishedIds, cel.id];
    setWishedIds(nextIds);
    showToast(`Sent warm wishes to ${cel.person}! 🎉`);
    if (dbStatus.connected) {
      try {
        await hrmsApi.saveSetting('wishedIds', { ids: nextIds });
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleToggleAcknowledgePolicy = async (policyId) => {
    const empId = persona.id;
    const target = policies.find((p) => p.id === policyId);
    const currentList = target?.acknowledgedBy || [];
    const nextAck = !currentList.includes(empId);
    const title = target?.title || '';

    setPolicies((prev) =>
      prev.map((p) => {
        if (p.id !== policyId) return p;
        const list = p.acknowledgedBy || [];
        return {
          ...p,
          acknowledgedBy: nextAck ? [...list, empId] : list.filter((id) => id !== empId),
        };
      })
    );
    showToast(
      nextAck
        ? `Acknowledged "${title}" policy ✓`
        : `Unmarked acknowledgement for "${title}"`
    );

    if (dbStatus.connected) {
      try {
        const res = await hrmsApi.toggleAcknowledgePolicy(policyId, empId);
        if (res.policy) {
          setPolicies((prev) => prev.map((p) => (p.id === policyId ? res.policy : p)));
        }
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleSavePolicy = async (payload, editingId) => {
    const todayLabel = '01 Dec 2026';
    if (editingId) {
      setPolicies((prev) =>
        prev.map((p) => (p.id === editingId ? { ...p, ...payload, updated: todayLabel } : p))
      );
      showToast(`Updated policy "${payload.title}"`);
      if (dbStatus.connected) {
        try {
          const updated = await hrmsApi.updatePolicy(editingId, payload);
          setPolicies((prev) => prev.map((p) => (p.id === editingId ? updated : p)));
        } catch (err) {
          showToast(`DB sync warning: ${err.message}`);
        }
      }
    } else {
      const created = {
        id: `pol-${Date.now()}`,
        ...payload,
        updated: todayLabel,
        acknowledgedBy: [],
      };
      setPolicies((prev) => [created, ...prev]);
      showToast(`Published new policy "${created.title}"`);
      if (dbStatus.connected) {
        try {
          const saved = await hrmsApi.createPolicy(created);
          setPolicies((prev) => prev.map((p) => (p.id === created.id ? saved : p)));
        } catch (err) {
          showToast(`DB sync warning: ${err.message}`);
        }
      }
    }
  };

  const handleDeletePolicy = async (policyId) => {
    const target = policies.find((p) => p.id === policyId);
    setPolicies((prev) => prev.filter((p) => p.id !== policyId));
    if (activePolicy?.id === policyId) setActivePolicy(null);
    if (activePolicyAck?.id === policyId) setActivePolicyAck(null);
    showToast(`Deleted policy "${target?.title || policyId}"`);
    if (dbStatus.connected) {
      try {
        await hrmsApi.deletePolicy(policyId);
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleQuickUploadPolicyPdf = async (policyId, fileName) => {
    setPolicies((prev) =>
      prev.map((p) =>
        p.id === policyId
          ? { ...p, pdfName: fileName, updated: '01 Dec 2026', isNew: true }
          : p
      )
    );
    showToast(`Uploaded PDF "${fileName}" to policy`);
    if (dbStatus.connected) {
      try {
        const updated = await hrmsApi.uploadPolicyPdf(policyId, fileName);
        setPolicies((prev) => prev.map((p) => (p.id === policyId ? updated : p)));
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleSaveTaxRegime = async (regime) => {
    setTaxRegime(regime);
    showToast(`Tax declaration saved under ${regime}`);
    if (dbStatus.connected) {
      try {
        await hrmsApi.saveSetting('taxRegime', { regime });
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleSaveNotificationPrefs = async (prefs) => {
    setNotificationPrefs(prefs);
    showToast('Workspace preferences saved');
    if (dbStatus.connected) {
      try {
        await hrmsApi.saveSetting('notificationPrefs', prefs);
      } catch (err) {
        showToast(`DB sync warning: ${err.message}`);
      }
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (dbStatus.connected) {
      try {
        await hrmsApi.markAllNotificationsRead();
      } catch {
        // Non-blocking
      }
    }
  };

  const handleResetDb = async () => {
    if (!dbStatus.connected) return;
    try {
      const res = await hrmsApi.resetDb();
      if (res.data) applyBootstrapData(res.data);
      await syncWithDatabase(true);
      showToast('Database reset and reseeded cleanly');
    } catch (err) {
      showToast(`Reset failed: ${err.message}`);
    }
  };

  const openAddPolicyModal = () => {
    setEditingPolicy(null);
    setPolicyEditorOpen(true);
  };

  const openEditPolicyModal = (pol) => {
    setEditingPolicy(pol);
    setPolicyEditorOpen(true);
  };

  const sidebarBadges = {
    pendingLeaves: leaveRequests.filter((l) => l.status === 'Pending').length,
    openTickets: hrRequests.filter((r) => r.status === 'Awaiting Approval').length,
    pendingExpenses: reimbursements.filter((r) => r.status === 'Pending').length,
  };

  const resolvedActivePolicy = activePolicy
    ? policies.find((p) => p.id === activePolicy.id) || activePolicy
    : null;
  const resolvedAckPolicy = activePolicyAck
    ? policies.find((p) => p.id === activePolicyAck.id) || activePolicyAck
    : null;

  return {
    persona,
    personaKey,
    authUser,
    authChecking,
    dbStatus,
    employees,
    announcements,
    policies,
    payrollReleased,
    activePage,
    setActivePage,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    sidebarBadges,
    punchState,
    attendanceRegularizations,
    leaveBalances,
    leaveRequests,
    hrRequests,
    reimbursements,
    notifications,
    wishedIds,
    taxRegime,
    notificationPrefs,
    toast,
    showToast,
    modals: {
      searchOpen,
      setSearchOpen,
      applyLeaveOpen,
      setApplyLeaveOpen,
      raiseRequestOpen,
      setRaiseRequestOpen,
      announcementsOpen,
      setAnnouncementsOpen,
      addEmployeeOpen,
      setAddEmployeeOpen,
      postAnnouncementOpen,
      setPostAnnouncementOpen,
      policyEditorOpen,
      setPolicyEditorOpen,
      editingPolicy,
      setEditingPolicy,
      activePayslip,
      setActivePayslip,
      resolvedActivePolicy,
      setActivePolicy,
      resolvedAckPolicy,
      setActivePolicyAck,
      activeDoc,
      setActiveDoc,
    },
    actions: {
      handleLogin,
      handleRegister,
      handleLogout,
      handleChangePassword,
      handleSwitchPersona,
      handlePunchIn,
      handlePunchOut,
      handleSubmitRegularization,
      handleWithdrawRegularization,
      handleApplyLeave,
      handleUpdateLeaveStatus,
      handleRaiseRequest,
      handleResolveHrRequest,
      handleAddReimbursement,
      handleUpdateReimbursementStatus,
      handleAddEmployee,
      handlePostAnnouncement,
      handleReleasePayroll,
      handleSaveProfile,
      handleSendWish,
      handleToggleAcknowledgePolicy,
      handleSavePolicy,
      handleDeletePolicy,
      handleQuickUploadPolicyPdf,
      handleSaveTaxRegime,
      handleSaveNotificationPrefs,
      handleMarkAllRead,
      handleResetDb,
      openAddPolicyModal,
      openEditPolicyModal,
      syncWithDatabase,
    },
  };
}
