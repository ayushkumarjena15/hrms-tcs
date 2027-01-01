import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import AdminDashboardView from './components/dashboard/AdminDashboardView';
import DashboardView from './components/dashboard/DashboardView';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import Tutorial from './components/tutorial/Tutorial';
import {
  AddEmployeeModal,
  AnnouncementsModal,
  ApplyLeaveModal,
  DocumentPreviewModal,
  GlobalSearchModal,
  NewUserOnboardingModal,
  PolicyAckModal,
  PolicyEditorModal,
  PolicyModal,
  PostAnnouncementModal,
  RaiseRequestModal,
  TemporaryPasswordModal,
} from './components/modals';
import { getAllowedRoles, getPersona, isAdminRole } from './data/roles';
import { formatJoinDate, resolveJoinDate } from './utils/profileDetails';
import { useHrmsPortal } from './hooks/useHrmsPortal';
import { useTickets } from './hooks/useTickets';
import RoleGovernancePage from './pages/admin/RoleGovernancePage';
import AttendancePage from './pages/attendance/AttendancePage';
import LoginView from './pages/auth/LoginView';
import SetPasswordView from './pages/auth/SetPasswordView';
import { ReimbursementsView } from './pages/finance/FinancePages';
import PayrollPage from './pages/finance/PayrollPage';
import LeaveTrackerPage from './pages/leaves/LeaveTrackerPage';
import {
  CelebrationsView,
  DigitalIdView,
  HolidayCalendarView,
} from './pages/people/DigitalAndCelebrationsPages';
import { EmployeeDirectoryView } from './pages/people/EmployeeDirectoryPage';
import OrgChartView from './pages/people/OrgChartView';
import { PoliciesView } from './pages/policies/PoliciesPage';
import { DocumentsView, PersonalInfoView } from './pages/profile/ProfileAndDocsPages';
import { getPersonalDocuments } from './utils/profileDetails';
import MyTeamPage from './pages/people/MyTeamPage';
import { teamOf } from './utils/myTeam';
import DatabasePage from './pages/database/DatabasePage';
import OnboardingPage from './pages/workforce/OnboardingPage';
import OffboardingPage from './pages/workforce/OffboardingPage';
import UnsavedChangesDialog from './components/common/UnsavedChangesDialog';
import { SettingsView } from './pages/workspace/SettingsPage';
import TicketsPage from './pages/workspace/TicketsPage';
import { HelpDeskView, RequestsView } from './pages/workspace/RequestsAndHelpdeskPage';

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

export default function App() {
  const portal = useHrmsPortal();
  const support = useTickets(
    Boolean(portal.authUser) && !portal.isHydrating && !portal.authUser?.mustChangePassword,
    portal.authUser?.id
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tutorialRequested, setTutorialRequested] = useState(false);

  // Restore Ctrl+K Global Search shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        portal.openModal('globalSearch');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [portal.openModal]);

  if (portal.isHydrating) {
    return (
      <div className="auth-loading-screen">
        <div className="auth-loading-card">Loading Trusent HRMS Portal...</div>
      </div>
    );
  }

  if (!portal.authUser) {
    return (
      <>
        <LoginView
          onLogin={portal.login}
        />
        {portal.toast && (
          <div className="hrms-toast">
            <Info size={16} />
            <span>{portal.toast.message}</span>
          </div>
        )}
      </>
    );
  }

  if (portal.authUser.mustChangePassword) {
    return (
      <SetPasswordView user={portal.authUser} onChangePassword={portal.changePassword} onLogout={portal.logout} />
    );
  }

  const personaBase = getPersona(portal.authUser);
  const currentEmpId = portal.authUser?.employeeId;
  const currentEmployeeRecord = (portal.employees || []).find((e) => e.id === currentEmpId);
  const rawJoinDate = resolveJoinDate({
    profile: portal.profile,
    employee: currentEmployeeRecord,
    authUser: portal.authUser,
    persona: personaBase,
  });
  const joinDateDisplay = formatJoinDate(rawJoinDate);

  // The gender saved in Profile decides which avatar is shown.
  const activePersonaObj = {
    ...personaBase,
    gender: portal.profile.gender || personaBase.gender,
    photo: portal.profile.photo,
    emergencyNumber:
      portal.profile.emergencyNumber ||
      (portal.profile.emergencyPhone
        ? `+91 ${String(portal.profile.emergencyPhone).replace(/\D/g, '').slice(-10)}`
        : '') ||
      personaBase.emergencyNumber,
    bloodGroup: portal.profile.bloodGroup || personaBase.bloodGroup,
    workLocation: portal.profile.workLocation || personaBase.workLocation,
    dateOfJoining: joinDateDisplay,
    dojDisplay: joinDateDisplay,
    joiningDate: joinDateDisplay,
  };

  const hasSavedEmergency = Boolean(
    (portal.profile.emergencyNumber && portal.profile.emergencyNumber !== 'Not entered') ||
    portal.profile.emergencyPhone
  );
  const hasSavedBloodGroup = Boolean(
    portal.profile.bloodGroup && portal.profile.bloodGroup !== 'Not entered'
  );
  const hasSavedEmail = Boolean(
    portal.profile.personalEmail &&
    portal.profile.personalEmail !== 'Not entered' &&
    portal.profile.personalEmail.includes('@')
  );
  const needsNewUserVerification =
    !hasSavedEmergency || !hasSavedBloodGroup || !hasSavedEmail;

  // Opens by itself once, after the first details are saved. Later only from the menu under the person's name.
  const hasTutorial = portal.persona !== 'super_admin' && portal.authUser.role !== 'super_admin';
  const showTutorial =
    hasTutorial && !needsNewUserVerification && (tutorialRequested || portal.authUser.tutorialDone === false);
  const openTutorial = () => {
    setSidebarCollapsed(false);
    setMobileMenuOpen(false);
    setTutorialRequested(true);
  };
  const closeTutorial = (skipped) => {
    setTutorialRequested(false);
    portal.finishTutorial();
    portal.selectMenu('home');
    if (skipped) portal.showToast('Tutorial skipped. To see it later, press your name at the top right.', 'info');
  };

  const currentProfile = portal.profile;
  const personalDocuments = getPersonalDocuments(currentProfile);

  const allowedRoles = getAllowedRoles(portal.authUser.role);

  // Nobody decides their own request.
  const countWaiting = (list) =>
    list.filter((r) => r.status === 'Pending' && r.employeeId !== portal.currentEmployeeId).length;

  const sidebarBadges = {
    pendingLeaves: countWaiting(portal.leaveRequests),
    pendingExpenses: countWaiting(portal.reimbursements),
    pendingCorrections: countWaiting(portal.regularizations),
    pendingExits: portal.offboardingRequests.filter(
      (r) =>
        r.employeeId !== portal.currentEmployeeId &&
        !r.status.startsWith('Rejected') &&
        r.approvals?.find((step) => step.status === 'Pending')?.roleKey === portal.persona
    ).length,
    openTickets: portal.hrRequests.filter((r) => r.status !== 'Resolved').length,
    supportTickets:
      portal.authUser.role === 'super_admin' ? support.tickets.filter((t) => t.status !== 'Resolved').length : 0,
  };

  const myTeam =
    portal.persona === 'manager'
      ? teamOf(portal.currentEmployeeId, {
          employees: portal.employees,
          teamPunches: portal.teamPunches,
          offboardingRequests: portal.offboardingRequests,
          waitingLists: [
            { menu: 'leaves', label: 'leave', list: portal.leaveRequests },
            { menu: 'attendance', label: 'attendance', list: portal.regularizations },
            { menu: 'reimbursements', label: 'claim', list: portal.reimbursements },
          ],
        })
      : [];

  const renderDashboard = () => (
    <DashboardView
      persona={activePersonaObj}
      personaKey={portal.persona}
      activeCompany={portal.activeCompany}
      currentEmployeeId={portal.currentEmployeeId}
      employees={portal.employees}
      punchState={portal.punchState}
      punchLogs={portal.punchLogs}
      attendanceDays={portal.attendanceDays}
      isPunching={portal.isPunching}
      onTogglePunch={portal.togglePunch}
      onNavigate={portal.selectMenu}
      leaveBalances={portal.leaveBalances}
      leaveRequests={portal.leaveRequests}
      regularizations={portal.regularizations}
      holidays={portal.holidays}
      personalDocuments={personalDocuments}
      announcements={portal.announcements}
      policies={portal.policies}
      mobileVerified={portal.mobileVerified}
      onVerifyMobileDevice={portal.verifyMobileDevice}
      onOpenPolicy={(pol) => portal.openModal('policyDetail', pol)}
      onOpenAddPolicy={() => portal.openModal('policyEditor', null)}
      onEditPolicy={(pol) => portal.openModal('policyEditor', pol)}
      onDeletePolicy={portal.deletePolicy}
      onOpenAckList={(pol) => portal.openModal('policyAck', pol)}
      onQuickUploadPdf={portal.uploadPolicyPdf}
      onOpenModal={portal.openModal}
    />
  );

  const renderSuperAdminDashboard = () => (
    <AdminDashboardView
      persona={activePersonaObj}
      activeCompany={portal.activeCompany}
      companies={portal.companies}
      onSwitchCompany={portal.switchCompany}
      employees={portal.employees}
      announcements={portal.announcements}
      onNavigate={portal.selectMenu}
    />
  );

  const renderMainContent = () => {
    if (portal.persona === 'super_admin' && SUPER_ADMIN_HIDDEN_MENUS.has(portal.activeMenu)) {
      return renderSuperAdminDashboard();
    }
    switch (portal.activeMenu) {
      case 'home':
        return portal.persona === 'super_admin' ? renderSuperAdminDashboard() : renderDashboard();

      case 'role-workspace':
        // HR Admin and managers have each tool on the page it belongs to.
        if (portal.persona !== 'super_admin') return renderDashboard();
        return (
          <RoleGovernancePage
            personaKey={portal.persona}
            activeCompany={portal.activeCompany}
            companies={portal.companies}
            canSwitchCompany={portal.canSwitchCompany}
            onSwitchCompany={portal.switchCompany}
            onCreateCompany={portal.createCompany}
            onUpdateCompany={portal.updateCompany}
            isSwitchingCompany={portal.isSwitchingCompany}
            users={portal.users}
            onUpdateUserRole={portal.updateUserRole}
            onIssueLogin={portal.issueLogin}
            onSetLoginActive={portal.setLoginActive}
            onOpenAddEmployee={() => portal.openModal('addEmployee', null)}
            onOpenPostAnnouncement={() => portal.openModal('postAnnouncement')}
            onOpenAddPolicy={() => portal.openModal('policyEditor', null)}
            employees={portal.employees}
            leaveRequests={portal.leaveRequests}
            reimbursements={portal.reimbursements}
            regularizations={portal.regularizations}
            hrRequests={portal.hrRequests}
            onboardingRecords={portal.onboardingRecords}
            offboardingRequests={portal.offboardingRequests}
            onUpdateLeaveStatus={portal.updateLeaveStatus}
            onUpdateReimbursementStatus={portal.updateReimbursementStatus}
            onUpdateRegularizationStatus={portal.updateRegularizationStatus}
            onResolveHrRequest={portal.resolveHrRequest}
            onApproveOffboarding={portal.approveOffboarding}
            onNavigate={portal.selectMenu}
            allowedRoles={allowedRoles}
            currentUserId={portal.authUser.id}
            currentEmployeeId={portal.currentEmployeeId}
          />
        );

      case 'org-chart':
        return (
          <OrgChartView
            persona={activePersonaObj}
            personaKey={portal.persona}
            activeCompany={portal.activeCompany}
            employees={portal.employees}
            users={portal.users}
            onSetReportingManager={portal.setReportingManager}
            onNavigate={portal.selectMenu}
            onShowToast={portal.showToast}
          />
        );

      case 'attendance':
        return (
          <AttendancePage
            activeSub={portal.activeSub}
            personaKey={portal.persona}
            currentEmployeeId={portal.currentEmployeeId}
            personaName={activePersonaObj.name}
            personaCity={
              portal.employees.find((e) => e.id === portal.currentEmployeeId)?.city ||
              activePersonaObj.city ||
              activePersonaObj.workLocation ||
              ''
            }
            activeCompany={portal.activeCompany}
            employees={portal.employees}
            holidays={portal.holidays}
            leaveRequests={portal.leaveRequests}
            punchState={portal.punchState}
            punchLogs={portal.punchLogs}
            attendanceDays={portal.attendanceDays}
            teamPunches={portal.teamPunches}
            offboardingRequests={portal.offboardingRequests}
            isPunching={portal.isPunching}
            onTogglePunch={portal.togglePunch}
            onProxyPunch={portal.proxyPunch}
            attendanceConfig={portal.attendanceConfig}
            onSaveAttendanceConfig={portal.saveAttendanceConfig}
            onSendAttendanceCommand={portal.sendAttendanceCommand}
            regularizations={portal.regularizations}
            onSubmitRegularization={portal.submitRegularization}
            onUpdateRegularizationStatus={portal.updateRegularizationStatus}
            onDeleteRegularization={portal.deleteRegularization}
          />
        );

      case 'leaves':
        return (
          <LeaveTrackerPage
            activeSub={portal.activeSub}
            personaKey={portal.persona}
            employees={portal.employees}
            leaveBalances={portal.leaveBalances}
            leaveRules={portal.leaveRules}
            leaveApprovalStages={portal.leaveApprovalStages}
            onSaveLeaveApprovalStages={portal.saveLeaveApprovalStages}
            onCreateLeaveRule={portal.createLeaveRule}
            onUpdateLeaveRule={portal.updateLeaveRule}
            onDeleteLeaveRule={portal.deleteLeaveRule}
            onRunAutoLapse={portal.runAutoLapse}
            holidays={portal.holidays}
            onAddHoliday={portal.addHoliday}
            onDeleteHoliday={portal.deleteHoliday}
            leaveRequests={portal.leaveRequests}
            onOpenApplyLeave={() => portal.openModal('applyLeave')}
            onApplyProxyLeave={portal.applyProxyLeave}
            onUpdateLeaveStatus={portal.updateLeaveStatus}
            onDeleteLeaveRequest={portal.deleteLeaveRequest}
            currentEmployeeId={portal.currentEmployeeId}
            onWithdrawLeave={portal.withdrawLeave}
            onEditLeave={portal.editLeave}
            onNavigate={portal.selectMenu}
          />
        );

      case 'payroll':
        return (
          <PayrollPage
            initialTab={portal.activeSub}
            activeCompany={portal.activeCompany}
            canManage={isAdminRole(portal.authUser.role) && isAdminRole(portal.persona)}
            canDecide={portal.authUser.role === 'hr_admin' && portal.persona === 'hr_admin'}
            ownEmployeeId={portal.currentEmployeeId}
            employees={portal.employees}
            mobileVerified={portal.mobileVerified}
            onShowToast={portal.showToast}
          />
        );

      case 'reimbursements':
        return (
          <ReimbursementsView
            personaKey={portal.persona}
            currentEmployeeId={portal.currentEmployeeId}
            reimbursements={portal.reimbursements}
            onAddReimbursement={portal.addReimbursement}
            onUpdateStatus={portal.updateReimbursementStatus}
          />
        );

      case 'requests':
        return (
          <RequestsView
            personaKey={portal.persona}
            currentEmployeeId={portal.currentEmployeeId}
            hrRequests={portal.hrRequests}
            onOpenRaiseRequest={(category) => portal.openModal('raiseRequest', { category })}
            onResolveRequest={portal.resolveHrRequest}
          />
        );

      case 'onboarding':
        return portal.persona === 'employee' ? (
          renderEmployeeDashboard()
        ) : (
          <OnboardingPage
            personaKey={portal.persona}
            personaName={activePersonaObj.name}
            onboardingRecords={portal.onboardingRecords}
            onCreateOnboarding={portal.createOnboarding}
            onUpdateOnboarding={portal.updateOnboarding}
            onDeleteOnboarding={portal.deleteOnboarding}
          />
        );

      case 'offboarding':
        return (
          <OffboardingPage
            personaKey={portal.persona}
            personaName={activePersonaObj.name}
            currentEmployeeId={portal.currentEmployeeId}
            offboardingRequests={portal.offboardingRequests}
            onCreateOffboarding={portal.createOffboarding}
            onApproveOffboarding={portal.approveOffboarding}
            onToggleChecklist={portal.toggleOffboardingChecklist}
          />
        );

      case 'policies':
        return (
          <PoliciesView
            personaKey={portal.persona}
            activeCompany={portal.activeCompany}
            currentEmployeeId={portal.currentEmployeeId}
            employees={portal.employees}
            policies={portal.policies}
            onOpenPolicy={(pol) => portal.openModal('policyDetail', pol)}
            onOpenAddPolicy={() => portal.openModal('policyEditor', null)}
            onEditPolicy={(pol) => portal.openModal('policyEditor', pol)}
            onDeletePolicy={portal.deletePolicy}
            onOpenAckList={(pol) => portal.openModal('policyAck', pol)}
            onQuickUploadPdf={portal.uploadPolicyPdf}
            onOpenPostAnnouncement={() => portal.openModal('postAnnouncement')}
          />
        );

      case 'helpdesk':
        return (
          <HelpDeskView
            persona={activePersonaObj}
            leaveBalances={portal.leaveBalances}
            attendanceConfig={portal.attendanceConfig}
            onRaiseTicketFromBot={portal.raiseHrRequest}
            onOpenRaiseRequest={(category) => portal.openModal('raiseRequest', { category })}
            onOpenApplyLeave={() => portal.openModal('applyLeave')}
            onNavigate={portal.selectMenu}
          />
        );

      case 'tickets':
        return (
          <TicketsPage
            isSuperAdmin={portal.authUser.role === 'super_admin'}
            tickets={support.tickets}
            error={support.error}
            onRefresh={support.refresh}
            onRaise={support.raise}
            onUpdate={support.update}
            onLoadScreenshot={support.loadScreenshot}
            onShowToast={portal.showToast}
          />
        );

      case 'my-team':
        if (portal.persona !== 'manager') return renderDashboard();
        return <MyTeamPage team={myTeam} onRefresh={portal.refreshTeam} onNavigate={portal.selectMenu} />;

      case 'employees':
        // Only HR Admin and Super Admin add or change employees.
        if (!isAdminRole(portal.persona)) return renderDashboard();
        return (
          <EmployeeDirectoryView
            employees={portal.employees}
            onboardingRecords={portal.onboardingRecords}
            offboardingRequests={portal.offboardingRequests}
            onNavigate={portal.selectMenu}
            users={portal.users}
            personaKey={portal.persona}
            currentEmployeeId={portal.currentEmployeeId}
            activeCompany={portal.activeCompany}
            onOpenAddEmployee={() => portal.openModal('addEmployee', null)}
            onOpenEditEmployee={(emp) => portal.openModal('addEmployee', emp)}
            onDeleteEmployee={portal.deleteEmployee}
            onIssueLogin={portal.issueLogin}
            onSetLoginActive={portal.setLoginActive}
            onUpdateUserRole={portal.updateUserRole}
            onSetReportingManager={portal.setReportingManager}
          />
        );

      case 'digital-id':
        return (
          <DigitalIdView
            persona={activePersonaObj}
            activeCompany={portal.activeCompany}
            employees={portal.employees}
            mobileVerified={portal.mobileVerified}
            onVerifyMobileDevice={portal.verifyMobileDevice}
            onShowToast={portal.showToast}
          />
        );

      case 'celebrations':
        return <CelebrationsView employees={portal.employees} />;

      case 'holidays':
        return <HolidayCalendarView holidays={portal.holidays} />;

      case 'profile':
        return (
          <PersonalInfoView
            persona={activePersonaObj}
            profile={currentProfile}
            verifiedContact={portal.verifiedContact}
            onSendContactCode={portal.sendContactCode}
            onVerifyContactCode={portal.verifyContactCode}
            activeSub={portal.activeSub}
            onSaveProfile={(data) => portal.saveProfile({ ...currentProfile, ...data })}
            onOpenDoc={(doc) => portal.openModal('docPreview', doc)}
            onShowToast={portal.showToast}
          />
        );

      case 'documents':
        return (
          <DocumentsView
            personalDocuments={personalDocuments}
            onSavePersonalDocuments={(docs) =>
              portal.saveProfile({ ...currentProfile, personalDocuments: docs })
            }
            onOpenDoc={(doc) => portal.openModal('docPreview', doc)}
            onShowToast={portal.showToast}
          />
        );

      case 'database':
        return portal.persona === 'super_admin' ? <DatabasePage onShowToast={portal.showToast} /> : null;

      case 'settings':
        return (
          <SettingsView
            activeCompany={portal.activeCompany}
            onUpdateCompany={portal.persona === 'hr_admin' ? portal.updateCompany : undefined}
            notificationPrefs={currentProfile.notificationPrefs}
            onSaveNotificationPrefs={(notificationPrefs) => portal.saveProfile({ ...currentProfile, notificationPrefs })}
            authUser={portal.authUser}
            onLogout={portal.logout}
            onShowToast={portal.showToast}
            onChangePassword={(currentPassword, newPassword) =>
              portal.changePassword({ currentPassword, newPassword })
            }
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="hrms-shell">
      <Sidebar
        personaKey={portal.persona}
        activeCompany={portal.activeCompany}
        badges={sidebarBadges}
        activeMenu={portal.activeMenu}
        activeSub={portal.activeSub}
        onSelectMenu={portal.selectMenu}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="hrms-main-area">
        <Topbar
          persona={activePersonaObj}
          personaKey={portal.persona}
          activeMenu={portal.activeMenu}
          notifications={portal.notifications}
          onMarkAllRead={portal.markAllNotificationsRead}
          companies={portal.companies}
          activeCompany={portal.activeCompany}
          activeCompanyId={portal.activeCompanyId}
          canSwitchCompany={portal.canSwitchCompany}
          onSwitchCompany={portal.switchCompany}
          isSwitchingCompany={portal.isSwitchingCompany}
          onToggleSidebar={() => {
            if (window.innerWidth <= 960) {
              setMobileMenuOpen((v) => !v);
            } else {
              setSidebarCollapsed((v) => !v);
            }
          }}
          onOpenSearch={() => portal.openModal('globalSearch')}
          onNavigate={portal.selectMenu}
          onOpenHelp={() => portal.selectMenu('helpdesk')}
          onOpenTutorial={hasTutorial ? openTutorial : undefined}
          onLogout={portal.logout}
        />

        <main className="hrms-content">{renderMainContent()}</main>
      </div>

      {/* Portal Modals */}
      <GlobalSearchModal
        open={portal.modals.active === 'globalSearch'}
        personaKey={portal.persona}
        onClose={portal.closeModal}
        onNavigate={(id, sub) => {
          portal.selectMenu(id, sub || '');
          portal.closeModal();
        }}
        policies={portal.policies}
        documents={personalDocuments}
        employees={portal.employees}
        onOpenPolicy={(pol) => portal.openModal('policyDetail', pol)}
        onOpenDoc={(doc) => portal.openModal('docPreview', doc)}
      />

      <AnnouncementsModal
        open={portal.modals.active === 'announcements'}
        onClose={portal.closeModal}
        announcements={portal.announcements}
        canManage={isAdminRole(portal.persona)}
        onDeleteAnnouncement={portal.deleteAnnouncement}
        onOpenPostAnnouncement={() => portal.openModal('postAnnouncement')}
      />

      <PostAnnouncementModal
        open={portal.modals.active === 'postAnnouncement'}
        onClose={portal.closeModal}
        onSubmit={portal.addAnnouncement}
      />

      <AddEmployeeModal
        open={portal.modals.active === 'addEmployee' && isAdminRole(portal.persona)}
        employee={portal.modals.data}
        employees={portal.employees}
        users={portal.users}
        canAddHrAdmin={portal.authUser.role === 'super_admin'}
        onClose={portal.closeModal}
        onSubmit={async (payload) => {
          const res = portal.modals.data?.id
            ? await portal.updateEmployee(portal.modals.data.id, payload)
            : await portal.addEmployee(payload);
          // A new employee's login details open in the same place, so they must not be closed here.
          if (res && !res.temporaryPassword) portal.closeModal();
        }}
      />

      {portal.modals.active === 'temporaryPassword' && (
        <TemporaryPasswordModal login={portal.modals.data} onClose={portal.closeModal} />
      )}

      <ApplyLeaveModal
        open={portal.modals.active === 'applyLeave'}
        leaveBalances={portal.leaveBalances}
        personaName={activePersonaObj.name}
        onSubmit={portal.applyLeave}
        onClose={portal.closeModal}
      />

      {portal.modals.active === 'raiseRequest' && (
        <RaiseRequestModal
          initialCategory={portal.modals.data?.category}
          onSubmit={portal.raiseHrRequest}
          onClose={portal.closeModal}
        />
      )}

      <DocumentPreviewModal
        doc={portal.modals.active === 'docPreview' ? portal.modals.data : null}
        persona={activePersonaObj}
        activeCompany={portal.activeCompany}
        onClose={portal.closeModal}
        onDownloadToast={(msg) => portal.showToast(msg, 'info')}
      />

      {portal.modals.active === 'policyDetail' && (
        <PolicyModal
          policy={portal.modals.data}
          personaKey={portal.persona}
          currentEmployeeId={portal.currentEmployeeId}
          employees={portal.employees}
          onToggleAcknowledge={portal.acknowledgePolicy}
          onDownloadToast={(msg) => portal.showToast(msg, 'info')}
          onClose={portal.closeModal}
        />
      )}

      <PolicyEditorModal
        open={portal.modals.active === 'policyEditor'}
        policy={portal.modals.data}
        onClose={portal.closeModal}
        onSave={(payload) => {
          if (portal.modals.data?.id) {
            portal.updatePolicy(portal.modals.data.id, payload);
          } else {
            portal.addPolicy(payload);
          }
          portal.closeModal();
        }}
      />

      {portal.modals.active === 'policyAck' && (
        <PolicyAckModal
          policy={portal.modals.data}
          employees={portal.employees}
          onClose={portal.closeModal}
        />
      )}

      <NewUserOnboardingModal
        open={needsNewUserVerification}
        user={portal.authUser}
        profile={currentProfile}
        onSaveProfile={(data) => portal.saveProfile({ ...currentProfile, ...data })}
        onLogout={portal.logout}
      />

      {showTutorial && (
        <Tutorial role={portal.persona} name={portal.authUser.name} onOpenPage={portal.selectMenu} onClose={closeTutorial} />
      )}

      <UnsavedChangesDialog onShowToast={portal.showToast} />

      {portal.toast && (
        <div className="hrms-toast">
          {portal.toast.tone === 'info' ? <Info size={16} /> : <CheckCircle2 size={16} />}
          <span>{portal.toast.message}</span>
        </div>
      )}
    </div>
  );
}
