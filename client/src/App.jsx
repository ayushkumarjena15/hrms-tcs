import React, { useState } from 'react';
import { CheckCircle2, Info, Loader2 } from 'lucide-react';
import AdminDashboardView from './components/dashboard/AdminDashboardView';
import DashboardView from './components/dashboard/DashboardView';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import {
  AddEmployeeModal,
  AnnouncementsModal,
  ApplyLeaveModal,
  DocumentPreviewModal,
  GlobalSearchModal,
  PayslipModal,
  PolicyAckModal,
  PolicyEditorModal,
  PolicyModal,
  PostAnnouncementModal,
  RaiseRequestModal,
} from './components/modals';
import { DEMO_USERS, isAdminRole } from './data/demoAccounts';
import { PAYSLIP_DATA } from './data/mockHrmsData';
import { useHrmsPortal } from './hooks/useHrmsPortal';
import RoleGovernancePage from './pages/admin/RoleGovernancePage';
import AttendancePage from './pages/attendance/AttendancePage';
import LoginView from './pages/auth/LoginView';
import { PayrollView, ReimbursementsView } from './pages/finance/FinancePages';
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
import OnboardingPage from './pages/workforce/OnboardingPage';
import OffboardingPage from './pages/workforce/OffboardingPage';
import { ReportsAndSettingsView } from './pages/workspace/ReportsAndSettingsPage';
import { HelpDeskView, RequestsView } from './pages/workspace/RequestsAndHelpdeskPage';

export default function App() {
  const portal = useHrmsPortal();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (portal.isHydrating) {
    return (
      <div className="app-loading-screen">
        <Loader2 size={28} className="spin-icon" />
        <p>Loading Trusent Enterprise HRMS Portal...</p>
      </div>
    );
  }

  if (!portal.authUser) {
    return (
      <LoginView
        onLogin={portal.login}
        onSsoLogin={portal.ssoLogin}
        onRegister={portal.register}
      />
    );
  }

  const activePersonaObj =
    portal.persona === portal.authUser.role
      ? { ...DEMO_USERS[portal.persona], ...portal.authUser }
      : DEMO_USERS[portal.persona] || portal.authUser;

  const currentProfile = portal.profiles[portal.persona] || portal.profiles.employee || {};
  const personalDocuments = currentProfile.documents || [];

  const renderMainContent = () => {
    switch (portal.activeMenu) {
      case 'home':
        return portal.persona === 'employee' ? (
          <DashboardView
            persona={activePersonaObj}
            personaKey={portal.persona}
            currentEmployeeId={portal.currentEmployeeId}
            employees={portal.employees}
            punchState={portal.punchState}
            onTogglePunch={portal.togglePunch}
            onPunchLogOpen={() => portal.selectMenu('attendance')}
            onNavigate={portal.selectMenu}
            leaveBalances={portal.leaveBalances}
            holidays={portal.holidays}
            celebrations={portal.celebrations}
            onWish={portal.wishCelebration}
            announcements={portal.announcements}
            policies={portal.policies}
            mobileVerified={portal.mobileVerified}
            onVerifyMobileDevice={portal.verifyMobileDevice}
            onOpenPolicy={(pol) => portal.openModal('policyDetail', pol)}
            onToggleAcknowledgePolicy={portal.acknowledgePolicy}
            onOpenAddPolicy={() => portal.openModal('policyEditor', null)}
            onEditPolicy={(pol) => portal.openModal('policyEditor', pol)}
            onDeletePolicy={portal.deletePolicy}
            onOpenAckList={(pol) => portal.openModal('policyAck', pol)}
            onQuickUploadPdf={portal.uploadPolicyPdf}
            onOpenModal={portal.openModal}
          />
        ) : (
          <AdminDashboardView
            persona={activePersonaObj}
            personaKey={portal.persona}
            currentEmployeeId={portal.currentEmployeeId}
            employees={portal.employees}
            leaveRequests={portal.leaveRequests}
            hrRequests={portal.hrRequests}
            reimbursements={portal.reimbursements}
            onboardingRecords={portal.onboardingRecords}
            offboardingRequests={portal.offboardingRequests}
            announcements={portal.announcements}
            policies={portal.policies}
            onUpdateLeaveStatus={portal.updateLeaveStatus}
            onResolveHrRequest={portal.resolveHrRequest}
            onUpdateReimbursementStatus={portal.updateReimbursementStatus}
            onOpenPolicy={(pol) => portal.openModal('policyDetail', pol)}
            onToggleAcknowledgePolicy={portal.acknowledgePolicy}
            onOpenAddPolicy={() => portal.openModal('policyEditor', null)}
            onEditPolicy={(pol) => portal.openModal('policyEditor', pol)}
            onDeletePolicy={portal.deletePolicy}
            onOpenAckList={(pol) => portal.openModal('policyAck', pol)}
            onQuickUploadPdf={portal.uploadPolicyPdf}
            onOpenModal={portal.openModal}
            onNavigate={portal.selectMenu}
          />
        );

      case 'role-workspace':
        return (
          <RoleGovernancePage
            personaKey={portal.persona}
            users={portal.users}
            onUpdateUserRole={portal.updateUserRole}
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
            onResetPortalData={portal.resetPortalData}
            dbStatus={portal.dbStatus}
          />
        );

      case 'org-chart':
        return (
          <OrgChartView
            persona={activePersonaObj}
            personaKey={portal.persona}
            employees={portal.employees}
            punchState={portal.punchState}
            onNavigate={portal.selectMenu}
            onShowToast={portal.showToast}
          />
        );

      case 'attendance':
        return (
          <AttendancePage
            activeSub={portal.activeSub}
            personaKey={portal.persona}
            punchState={portal.punchState}
            punchLogs={portal.punchLogs}
            onTogglePunch={portal.togglePunch}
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
            onCreateLeaveRule={portal.createLeaveRule}
            onDeleteLeaveRule={portal.deleteLeaveRule}
            onRunAutoLapse={portal.runAutoLapse}
            holidays={portal.holidays}
            onAddHoliday={portal.addHoliday}
            onDeleteHoliday={portal.deleteHoliday}
            leaveRequests={portal.leaveRequests}
            onOpenApplyLeave={() => portal.openModal('applyLeave')}
            onApplyProxyLeave={portal.applyProxyLeave}
            onUpdateLeaveStatus={portal.updateLeaveStatus}
          />
        );

      case 'payroll':
        return (
          <PayrollView
            persona={activePersonaObj}
            mobileVerified={portal.mobileVerified}
            onOpenPayslip={() => portal.openModal('payslip')}
            onShowToast={portal.showToast}
          />
        );

      case 'reimbursements':
        return (
          <ReimbursementsView
            personaKey={portal.persona}
            reimbursements={portal.reimbursements}
            onAddReimbursement={portal.addReimbursement}
            onUpdateStatus={portal.updateReimbursementStatus}
          />
        );

      case 'requests':
        return (
          <RequestsView
            personaKey={portal.persona}
            hrRequests={portal.hrRequests}
            onOpenRaiseRequest={() => portal.openModal('raiseRequest')}
            onResolveRequest={portal.resolveHrRequest}
          />
        );

      case 'onboarding':
        return (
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
            currentEmployeeId={portal.currentEmployeeId}
            employees={portal.employees}
            policies={portal.policies}
            onOpenPolicy={(pol) => portal.openModal('policyDetail', pol)}
            onToggleAcknowledgePolicy={portal.acknowledgePolicy}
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
            onOpenApplyLeave={() => portal.openModal('applyLeave')}
            onNavigate={portal.selectMenu}
          />
        );

      case 'employees':
        return (
          <EmployeeDirectoryView
            employees={portal.employees}
            onOpenAddEmployee={() => portal.openModal('addEmployee')}
          />
        );

      case 'digital-id':
        return (
          <DigitalIdView
            persona={activePersonaObj}
            mobileVerified={portal.mobileVerified}
            onVerifyMobileDevice={portal.verifyMobileDevice}
            onShowToast={portal.showToast}
          />
        );

      case 'celebrations':
        return (
          <CelebrationsView
            celebrations={portal.celebrations}
            holidays={portal.holidays}
            onWish={portal.wishCelebration}
          />
        );

      case 'profile':
        return (
          <PersonalInfoView
            persona={isAdminRole(portal.persona) ? 'admin' : 'employee'}
            activeSub={portal.activeSub}
            onSaveProfile={(data) => portal.saveProfile(portal.persona, data)}
            onOpenDoc={(doc) => portal.openModal('docPreview', doc)}
            onShowToast={portal.showToast}
          />
        );

      case 'documents':
        return (
          <DocumentsView
            personalDocuments={personalDocuments}
            onSavePersonalDocuments={(docs) =>
              portal.saveProfile(portal.persona, { ...currentProfile, documents: docs })
            }
            onOpenDoc={(doc) => portal.openModal('docPreview', doc)}
            onShowToast={portal.showToast}
          />
        );

      case 'settings':
        return (
          <ReportsAndSettingsView
            mode="settings"
            dbStatus={portal.dbStatus}
            onResetDb={portal.resetPortalData}
            onChangePassword={(currentPassword, newPassword) =>
              portal.changePassword({ currentPassword, newPassword })
            }
            employees={portal.employees}
            leaveRequests={portal.leaveRequests}
            hrRequests={portal.hrRequests}
            reimbursements={portal.reimbursements}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="hrms-app-shell">
      <Sidebar
        personaKey={portal.persona}
        activeMenu={portal.activeMenu}
        onSelectMenu={portal.selectMenu}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="hrms-main-col">
        <Topbar
          persona={activePersonaObj}
          personaKey={portal.persona}
          activeMenu={portal.activeMenu}
          notifications={portal.notifications}
          onMarkAllRead={portal.markAllNotificationsRead}
          onSwitchPersona={portal.switchPersona}
          onOpenSearch={() => portal.openModal('globalSearch')}
          onNavigate={portal.selectMenu}
          onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
          onLogout={portal.logout}
        />

        <main className="hrms-content-area">{renderMainContent()}</main>
      </div>

      {/* Portal Modals */}
      <GlobalSearchModal
        open={portal.modals.active === 'globalSearch'}
        onClose={portal.closeModal}
        onNavigate={(id, sub) => {
          portal.selectMenu(id, sub || '');
          portal.closeModal();
        }}
        policies={portal.policies}
        announcements={portal.announcements}
        employees={portal.employees}
      />

      <AnnouncementsModal
        open={portal.modals.active === 'announcements'}
        onClose={portal.closeModal}
        announcements={portal.announcements}
      />

      <PostAnnouncementModal
        open={portal.modals.active === 'postAnnouncement'}
        onClose={portal.closeModal}
        onSubmit={portal.addAnnouncement}
      />

      <AddEmployeeModal
        open={portal.modals.active === 'addEmployee'}
        onClose={portal.closeModal}
        onSubmit={portal.addEmployee}
      />

      {portal.modals.active === 'applyLeave' && (
        <ApplyLeaveModal
          leaveBalances={portal.leaveBalances}
          personaName={activePersonaObj.name}
          onSubmit={portal.applyLeave}
          onClose={portal.closeModal}
        />
      )}

      {portal.modals.active === 'raiseRequest' && (
        <RaiseRequestModal
          onSubmit={portal.raiseHrRequest}
          onClose={portal.closeModal}
        />
      )}

      {portal.modals.active === 'payslip' && (
        <PayslipModal
          payslip={PAYSLIP_DATA}
          persona={activePersonaObj}
          onClose={portal.closeModal}
          onDownloadToast={(msg) => portal.showToast(msg, 'info')}
        />
      )}

      {portal.modals.active === 'docPreview' && (
        <DocumentPreviewModal
          doc={portal.modals.data}
          persona={activePersonaObj}
          onClose={portal.closeModal}
          onDownloadToast={(msg) => portal.showToast(msg, 'info')}
        />
      )}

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
          onRemind={(name) => portal.showToast(`Reminder sent to ${name}`, 'info')}
        />
      )}

      {portal.toast && (
        <div className={`hrms-toast ${portal.toast.tone || 'success'}`}>
          {portal.toast.tone === 'info' ? <Info size={16} /> : <CheckCircle2 size={16} />}
          <span>{portal.toast.message}</span>
        </div>
      )}
    </div>
  );
}
