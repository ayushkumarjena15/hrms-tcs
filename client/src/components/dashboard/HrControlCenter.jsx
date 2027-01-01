import React, { useState } from 'react';
import { CalendarClock, Megaphone, Shield, ShieldCheck, UserCheck, UserPlus, Wallet } from 'lucide-react';
import { ProxyAttendanceModal } from '../attendance/ProxyAttendancePanel';

/** The HR Admin's shortcuts, on top of the Role Governance page. */
export default function HrControlCenter({
  employees,
  currentEmployeeId,
  onProxyPunch,
  onOpenAddPolicy,
  onOpenPostAnnouncement,
  onOpenAddEmployee,
  onNavigate,
}) {
  const [showProxyModal, setShowProxyModal] = useState(false);

  return (
    <>
      <div className="admin-banner">
        <span className="admin-shield-badge">
          <Shield size={15} /> HR Admin Control Center
        </span>
        <div className="dash-header-actions">
          <button type="button" className="btn-primary" onClick={() => onNavigate('leaves', 'rules')}>
            <CalendarClock size={15} /> Leave Rules &amp; Holidays
          </button>
          <button type="button" className="btn-outline" onClick={() => setShowProxyModal(true)}>
            <UserCheck size={15} /> Proxy Attendance
          </button>
          <button type="button" className="btn-outline" onClick={() => onNavigate('payroll')}>
            <Wallet size={15} /> Payroll
          </button>
          <button type="button" className="btn-outline" onClick={onOpenAddPolicy}>
            <ShieldCheck size={15} /> Add Rule / Policy
          </button>
          <button type="button" className="btn-outline" onClick={onOpenPostAnnouncement}>
            <Megaphone size={15} /> Upload Notice
          </button>
          <button type="button" className="btn-outline" onClick={onOpenAddEmployee}>
            <UserPlus size={15} /> Add Employee
          </button>
        </div>
      </div>
      <ProxyAttendanceModal
        open={showProxyModal}
        personaKey="hr_admin"
        currentEmployeeId={currentEmployeeId}
        employees={employees}
        onClose={() => setShowProxyModal(false)}
        onSubmit={onProxyPunch}
      />
    </>
  );
}
