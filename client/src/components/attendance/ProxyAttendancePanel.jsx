import React, { useEffect, useState } from 'react';
import { UserCheck, X } from 'lucide-react';
import { getTodayYmd } from '../../utils/attendanceCalendar';

/** Reusable form allowing Reporting Managers (for reportees) and HR Admins (for company staff) to log proxy attendance. */
export function ProxyAttendancePanel({
  personaKey,
  currentEmployeeId = '',
  employees = [],
  onSubmit,
  onDone,
  embedded = true,
}) {
  const isManager = personaKey === 'manager';
  const eligibleEmployees = employees.filter((e) => {
    if (!e?.id || e.id === currentEmployeeId) return false;
    return isManager ? e.reportingManagerId === currentEmployeeId : true;
  });

  const todayYmd = getTodayYmd();
  const [employeeId, setEmployeeId] = useState(() => eligibleEmployees[0]?.id || '');
  const [action, setAction] = useState('Full-Day');
  const [punchDate, setPunchDate] = useState(todayYmd);
  const [inTime, setInTime] = useState('09:30');
  const [outTime, setOutTime] = useState('18:30');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!eligibleEmployees.some((e) => e.id === employeeId)) {
      setEmployeeId(eligibleEmployees[0]?.id || '');
    }
  }, [employees, currentEmployeeId, personaKey]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!employeeId || !onSubmit || submitting) return;
    setSubmitting(true);
    try {
      const res = await onSubmit({
        employeeId,
        action,
        punchDate,
        inTime,
        outTime,
        time: action === 'Check-Out' ? outTime : inTime,
        reason: reason.trim() || 'Proxy attendance logged by Manager / HR',
      });
      if (res) {
        setReason('');
        onDone?.();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedEmp = eligibleEmployees.find((e) => e.id === employeeId);

  const formContent =
    eligibleEmployees.length === 0 ? (
      <div className="admin-empty-box">
        {isManager
          ? 'No direct reportees assigned to you in this company yet.'
          : 'No employees available for proxy attendance in this company.'}
      </div>
    ) : (
      <form className="modal-form" onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <label>
            Select Employee
            <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required>
              {eligibleEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.id} · {emp.department})
                </option>
              ))}
            </select>
          </label>
          <label>
            Attendance Date
            <input
              type="date"
              value={punchDate}
              max={todayYmd}
              onChange={(e) => setPunchDate(e.target.value)}
              required
            />
          </label>
        </div>

        <div className="proxy-mode-row">
          <span className="proxy-mode-lbl">Punch Type</span>
          <div className="tab-pills">
            {['Full-Day', 'Check-In', 'Check-Out'].map((mode) => (
              <button
                key={mode}
                type="button"
                className={action === mode ? 'active' : ''}
                onClick={() => setAction(mode)}
              >
                {mode === 'Full-Day' ? 'Full Day (In & Out)' : mode}
              </button>
            ))}
          </div>
        </div>

        <div className={action === 'Full-Day' ? 'form-grid-2' : undefined}>
          {action !== 'Check-Out' && (
            <label>
              Check-In Time
              <input type="time" value={inTime} onChange={(e) => setInTime(e.target.value)} required />
            </label>
          )}
          {action !== 'Check-In' && (
            <label>
              Check-Out Time
              <input type="time" value={outTime} onChange={(e) => setOutTime(e.target.value)} required />
            </label>
          )}
        </div>

        <label>
          Reason / Remark
          <input
            type="text"
            placeholder="e.g., Field visit, biometric failure, or remote shift assistance"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>

        <div className={embedded ? undefined : 'modal-actions'}>
          {!embedded && (
            <button type="button" className="btn-outline" onClick={onDone}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={submitting}>
            <UserCheck size={15} />{' '}
            {submitting
              ? 'Recording...'
              : `Mark Proxy ${action} for ${selectedEmp?.name || 'Employee'}`}
          </button>
        </div>
      </form>
    );

  if (!embedded) return formContent;

  return (
    <div className="hrms-card">
      <div className="card-head">
        <div>
          <h3>
            <UserCheck size={16} className="txt-blue" /> Proxy Attendance
          </h3>
          <p className="muted-sm">
            {isManager
              ? 'Mark Check-In, Check-Out, or Full-Day attendance for your direct reportees.'
              : 'Mark Check-In, Check-Out, or Full-Day attendance for any employee in your company.'}
          </p>
        </div>
        <span className="pill-purple">{isManager ? 'Manager Proxy' : 'HR Admin Proxy'}</span>
      </div>
      {formContent}
    </div>
  );
}

/** Modal wrapper allowing Managers and HR Admins to record proxy attendance straight from the dashboard. */
export function ProxyAttendanceModal({
  open = false,
  personaKey,
  currentEmployeeId = '',
  employees = [],
  onClose,
  onSubmit,
}) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <UserCheck size={18} className="txt-blue" />
            <h3>Take Proxy Attendance</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <ProxyAttendancePanel
          personaKey={personaKey}
          currentEmployeeId={currentEmployeeId}
          employees={employees}
          onSubmit={onSubmit}
          onDone={onClose}
          embedded={false}
        />
      </div>
    </div>
  );
}
