import React from 'react';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import DashboardView from './components/dashboard/DashboardView';
import AdminDashboardView from './components/dashboard/AdminDashboardView';
import {
  GlobalSearchModal,
  ApplyLeaveModal,
  RaiseRequestModal,
  PayslipModal,
  PolicyModal,
  DocumentPreviewModal,
  AnnouncementsModal,
  AddEmployeeModal,
  PostAnnouncementModal,
  PolicyEditorModal,
  PolicyAckModal,
} from './components/modals';
import LoginView from './pages/auth/LoginView';
import OrgChartView from './pages/people/OrgChartView';
import { EmployeeDirectoryView } from './pages/people/EmployeeDirectoryPage';
import { DigitalIdView, HolidaysAndCelebrationsView } from './pages/people/DigitalAndCelebrationsPages';
import { PersonalInfoView, DocumentsView } from './pages/profile/ProfileAndDocsPages';
import { PunchAndAttendanceView, AdminAttendanceMonitorView } from './pages/attendance/AttendancePage';
import { LeaveTrackerView } from './pages/leaves/LeaveTrackerPage';
import { PayslipsAndPayrollView, TaxInvestmentsView, ReimbursementsView } from './pages/finance/FinancePages';
import { PoliciesView } from './pages/policies/PoliciesPage';
import { RequestsAndHelpdeskView } from './pages/workspace/RequestsAndHelpdeskPage';
import { ReportsAndSettingsView } from './pages/workspace/ReportsAndSettingsPage';
import { PERSONAL_DOCUMENTS } from './data/mockHrmsData';
import { useHrmsPortal } from './hooks/useHrmsPortal';

export default function App() {
  const portal = useHrmsPortal();
  const {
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
    modals,
    actions,
  } = portal;

  const renderPage = () => {
    if (activePage === 'dashboard') {
      if (personaKey === 'admin') {
        return (
          <AdminDashboardView
            persona={persona}
            employees={employees}
            leaveRequests={leaveRequests}
            hrRequests={hrRequests}
            reimbursements={reimbursements}
            payrollReleased={payrollReleased}
            policies={policies}
            announcements={announcements}
            onUpdateLeaveStatus={actions.handleUpdateLeaveStatus}
            onResolveHrRequest={actions.handleResolveHrRequest}
            onUpdateReimbursementStatus={actions.handleUpdateReimbursementStatus}
            onReleasePayroll={actions.handleReleasePayroll}
            onNavigate={setActivePage}
            onOpenAddEmployee={() => modals.setAddEmployeeOpen(true)}
            onOpenPostAnnouncement={() => modals.setPostAnnouncementOpen(true)}
            onOpenAnnouncements={() => modals.setAnnouncementsOpen(true)}
            onOpenPolicy={modals.setActivePolicy}
            onOpenAddPolicy={actions.openAddPolicyModal}
            onEditPolicy={actions.openEditPolicyModal}
            onDeletePolicy={actions.handleDeletePolicy}
            onOpenAckList={modals.setActivePolicyAck}
            onQuickUploadPdf={actions.handleQuickUploadPolicyPdf}
          />
        );
      }

      return (
        <DashboardView
          persona={persona}
          punchState={punchState}
          onPunchIn={actions.handlePunchIn}
          onPunchOut={actions.handlePunchOut}
          leaveBalances={leaveBalances}
          policies={policies}
          announcements={announcements}
          onNavigate={setActivePage}
          onOpenApplyLeave={() => modals.setApplyLeaveOpen(true)}
          onOpenRaiseRequest={() => modals.setRaiseRequestOpen(true)}
          onOpenPayslip={modals.setActivePayslip}
          onOpenPolicy={modals.setActivePolicy}
          onToggleAcknowledgePolicy={actions.handleToggleAcknowledgePolicy}
          onOpenDoc={modals.setActiveDoc}
          onOpenAnnouncements={() => modals.setAnnouncementsOpen(true)}
          onSendWish={actions.handleSendWish}
          wishedIds={wishedIds}
        />
      );
    }

    if (activePage === 'org-chart') {
      return (
        <OrgChartView
          persona={persona}
          personaKey={personaKey}
          employees={employees}
          punchState={punchState}
          onNavigate={setActivePage}
          onShowToast={showToast}
        />
      );
    }

    if (activePage === 'admin-employees') {
      return (
        <EmployeeDirectoryView
          employees={employees}
          onOpenAddEmployee={() => modals.setAddEmployeeOpen(true)}
        />
      );
    }

    if (activePage === 'admin-attendance') {
      return <AdminAttendanceMonitorView employees={employees} />;
    }

    if (activePage.startsWith('personal')) {
      return (
        <PersonalInfoView
          persona={persona}
          activeSub={activePage}
          onSaveProfile={actions.handleSaveProfile}
          onOpenDoc={modals.setActiveDoc}
          onShowToast={showToast}
        />
      );
    }

    if (activePage === 'punch' || activePage.startsWith('attendance')) {
      return (
        <PunchAndAttendanceView
          persona={persona}
          punchState={punchState}
          onPunchIn={actions.handlePunchIn}
          onPunchOut={actions.handlePunchOut}
          attendanceRegularizations={attendanceRegularizations}
          onSubmitRegularization={actions.handleSubmitRegularization}
          onWithdrawRegularization={actions.handleWithdrawRegularization}
          onShowToast={showToast}
        />
      );
    }

    if (activePage === 'leave') {
      return (
        <LeaveTrackerView
          personaKey={personaKey}
          leaveBalances={leaveBalances}
          leaveRequests={leaveRequests}
          onOpenApplyLeave={() => modals.setApplyLeaveOpen(true)}
          onUpdateLeaveStatus={actions.handleUpdateLeaveStatus}
        />
      );
    }

    if (activePage === 'payslips' || activePage === 'payroll') {
      return (
        <PayslipsAndPayrollView
          persona={persona}
          personaKey={personaKey}
          employees={employees}
          payrollReleased={payrollReleased}
          onReleasePayroll={actions.handleReleasePayroll}
          onOpenPayslip={modals.setActivePayslip}
        />
      );
    }

    if (activePage === 'digital-id') {
      return <DigitalIdView persona={persona} onShowToast={showToast} />;
    }

    if (activePage === 'documents') {
      return (
        <DocumentsView
          personalDocuments={persona.personalDocuments || PERSONAL_DOCUMENTS}
          onSavePersonalDocuments={(nextDocs) => actions.handleSaveProfile({ personalDocuments: nextDocs })}
          onOpenDoc={modals.setActiveDoc}
          onShowToast={showToast}
        />
      );
    }

    if (activePage === 'tax') {
      return (
        <TaxInvestmentsView
          taxRegime={taxRegime}
          onSaveTaxRegime={actions.handleSaveTaxRegime}
          onShowToast={showToast}
        />
      );
    }

    if (activePage === 'reimbursements') {
      return (
        <ReimbursementsView
          personaKey={personaKey}
          reimbursements={reimbursements}
          onAddReimbursement={actions.handleAddReimbursement}
          onUpdateReimbursementStatus={actions.handleUpdateReimbursementStatus}
        />
      );
    }

    if (activePage.startsWith('hr-') || activePage === 'helpdesk') {
      return (
        <RequestsAndHelpdeskView
          personaKey={personaKey}
          hrRequests={hrRequests}
          onOpenRaiseRequest={() => modals.setRaiseRequestOpen(true)}
          onResolveHrRequest={actions.handleResolveHrRequest}
          mode={activePage === 'helpdesk' ? 'helpdesk' : 'requests'}
        />
      );
    }

    if (activePage === 'policy') {
      return (
        <PoliciesView
          personaKey={personaKey}
          currentEmployeeId={persona.id}
          employees={employees}
          policies={policies}
          onOpenPolicy={modals.setActivePolicy}
          onToggleAcknowledgePolicy={actions.handleToggleAcknowledgePolicy}
          onOpenAddPolicy={actions.openAddPolicyModal}
          onEditPolicy={actions.openEditPolicyModal}
          onDeletePolicy={actions.handleDeletePolicy}
          onOpenAckList={modals.setActivePolicyAck}
          onQuickUploadPdf={actions.handleQuickUploadPolicyPdf}
          onOpenPostAnnouncement={() => modals.setPostAnnouncementOpen(true)}
        />
      );
    }

    if (activePage === 'holidays' || activePage === 'celebrations') {
      return (
        <HolidaysAndCelebrationsView
          mode={activePage}
          onSendWish={actions.handleSendWish}
          wishedIds={wishedIds}
        />
      );
    }

    return (
      <ReportsAndSettingsView
        mode={activePage}
        dbStatus={dbStatus}
        onRefreshDb={() => actions.syncWithDatabase(false)}
        onResetDb={actions.handleResetDb}
        notificationPrefs={notificationPrefs}
        onSaveNotificationPrefs={actions.handleSaveNotificationPrefs}
        authUser={authUser}
        onChangePassword={actions.handleChangePassword}
        onLogout={actions.handleLogout}
        onShowToast={showToast}
      />
    );
  };

  if (authChecking) {
    return (
      <div className="auth-loading-screen">
        <div className="auth-loading-card">Loading Trusent HRMS Portal...</div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <>
        <LoginView
          dbStatus={dbStatus}
          onLogin={actions.handleLogin}
          onRegister={actions.handleRegister}
        />
        {toast && <div className="hrms-toast">{toast}</div>}
      </>
    );
  }

  return (
    <div className="hrms-shell">
      <Sidebar
        personaKey={personaKey}
        badges={sidebarBadges}
        activePage={activePage}
        onNavigate={setActivePage}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="hrms-main-area">
        <Topbar
          persona={persona}
          personaKey={personaKey}
          authUser={authUser}
          activePage={activePage}
          onSwitchPersona={actions.handleSwitchPersona}
          onToggleSidebar={() => {
            if (window.innerWidth <= 960) {
              setMobileSidebarOpen((v) => !v);
            } else {
              setSidebarCollapsed((v) => !v);
            }
          }}
          onOpenSearch={() => modals.setSearchOpen(true)}
          notifications={notifications}
          onMarkAllRead={actions.handleMarkAllRead}
          onNavigate={setActivePage}
          onOpenHelp={() => showToast('Tip: Press Ctrl + K for Global Search across HRMS')}
          onLogout={actions.handleLogout}
        />

        <main className="hrms-content">{renderPage()}</main>
      </div>

      <GlobalSearchModal
        open={modals.searchOpen}
        onClose={() => modals.setSearchOpen(false)}
        onNavigate={setActivePage}
        onOpenPolicy={modals.setActivePolicy}
        onOpenDoc={modals.setActiveDoc}
        policies={policies}
      />
      <ApplyLeaveModal
        open={modals.applyLeaveOpen}
        onClose={() => modals.setApplyLeaveOpen(false)}
        leaveBalances={leaveBalances}
        onSubmit={actions.handleApplyLeave}
      />
      <RaiseRequestModal
        open={modals.raiseRequestOpen}
        onClose={() => modals.setRaiseRequestOpen(false)}
        onSubmit={actions.handleRaiseRequest}
      />
      <PayslipModal
        payslip={modals.activePayslip}
        persona={persona}
        onClose={() => modals.setActivePayslip(null)}
        onDownloadToast={showToast}
      />
      <PolicyModal
        policy={modals.resolvedActivePolicy}
        personaKey={personaKey}
        currentEmployeeId={persona.id}
        employees={employees}
        onToggleAcknowledge={actions.handleToggleAcknowledgePolicy}
        onDownloadToast={showToast}
        onClose={() => modals.setActivePolicy(null)}
      />
      <PolicyEditorModal
        open={modals.policyEditorOpen}
        policy={modals.editingPolicy}
        onClose={() => {
          modals.setPolicyEditorOpen(false);
          modals.setEditingPolicy(null);
        }}
        onSave={actions.handleSavePolicy}
      />
      <PolicyAckModal
        policy={modals.resolvedAckPolicy}
        employees={employees}
        onClose={() => modals.setActivePolicyAck(null)}
        onRemind={(emp, pol) =>
          showToast(`Acknowledgement reminder sent to ${emp.name} for "${pol.title}"`)
        }
      />
      <DocumentPreviewModal
        doc={modals.activeDoc}
        persona={persona}
        onClose={() => modals.setActiveDoc(null)}
        onDownloadToast={showToast}
      />
      <AnnouncementsModal
        open={modals.announcementsOpen}
        onClose={() => modals.setAnnouncementsOpen(false)}
        announcements={announcements}
      />
      <AddEmployeeModal
        open={modals.addEmployeeOpen}
        onClose={() => modals.setAddEmployeeOpen(false)}
        onSubmit={actions.handleAddEmployee}
      />
      <PostAnnouncementModal
        open={modals.postAnnouncementOpen}
        onClose={() => modals.setPostAnnouncementOpen(false)}
        onSubmit={actions.handlePostAnnouncement}
      />

      {toast && <div className="hrms-toast">{toast}</div>}
    </div>
  );
}
