import React, { useEffect, useState } from 'react';
import { KeyRound, X, UserPlus, UserCog } from 'lucide-react';
import { ROLE_META } from '../../data/demoAccounts';

const DEPT_SUGGESTIONS = [
  'Engineering',
  'Design',
  'Quality Assurance',
  'HR & Ops',
  'Finance',
  'Operations',
  'Payments Core',
  'Bioinformatics',
];

const CITY_OPTIONS = ['Gurugram', 'Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Delhi NCR'];

export function AddEmployeeModal({ open, employee = null, managers = [], canAddHrAdmin = false, onClose, onSubmit }) {
  const isEditing = Boolean(employee?.id);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [designation, setDesignation] = useState('Software Engineer');
  const [department, setDepartment] = useState('Engineering');
  const [city, setCity] = useState('Gurugram');
  const [location, setLocation] = useState('Gurugram Office');
  const [employmentType, setEmploymentType] = useState('Full-Time Employee');
  const [status, setStatus] = useState('Present');
  const [email, setEmail] = useState('');
  const [reportingManagerId, setReportingManagerId] = useState('');
  const [salaryMonthly, setSalaryMonthly] = useState('75000');
  const [joiningDate, setJoiningDate] = useState('');

  useEffect(() => {
    if (!open) return;
    if (employee) {
      setName(employee.name || '');
      setDesignation(employee.designation || 'Software Engineer');
      setDepartment(employee.department || 'Engineering');
      setCity(employee.city || 'Gurugram');
      setLocation(employee.location || `${employee.city || 'Gurugram'} Office`);
      setEmploymentType(employee.employmentType || 'Full-Time Employee');
      setStatus(employee.status || 'Present');
      setEmail(employee.email || '');
      setReportingManagerId(employee.reportingManagerId || '');
      setSalaryMonthly(String(employee.salaryMonthly ?? 75000));
      setJoiningDate((employee.joiningDate || '').slice(0, 10));
    } else {
      setName('');
      setRole('');
      setDesignation('Software Engineer');
      setDepartment('Engineering');
      setCity('Gurugram');
      setLocation('Gurugram Office');
      setEmploymentType('Full-Time Employee');
      setStatus('Present');
      setEmail('');
      setReportingManagerId(managers[0]?.id || '');
      setSalaryMonthly('75000');
      setJoiningDate(new Date().toISOString().slice(0, 10));
    }
    // Only when the form opens: the managers list is new on every render and would wipe what was typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, employee]);

  if (!open) return null;

  const eligibleManagers = managers.filter((m) => m.id !== employee?.id);

  // The parent closes the form after a success, so nothing typed is lost when the server refuses it.
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    await onSubmit({
      ...(!isEditing && { role }),
      name: name.trim(),
      designation: designation.trim(),
      department: department.trim() || 'Engineering',
      city: city.trim() || 'Gurugram',
      location: location.trim() || `${city} Office`,
      employmentType,
      status,
      email: email.trim(),
      reportingManagerId: reportingManagerId || null,
      salaryMonthly: Number(salaryMonthly) || 0,
      joiningDate: joiningDate || null,
    });
    setSaving(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            {isEditing ? <UserCog size={18} className="txt-blue" /> : <UserPlus size={18} className="txt-blue" />}
            <h3>{isEditing ? `Edit Employee — ${employee.name} (${employee.id})` : 'Add New Employee'}</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Full Name
            <input
              type="text"
              placeholder="e.g., Meera Joshi"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          {!isEditing && (
            <label>
              Role in the portal
              <select value={role} onChange={(e) => setRole(e.target.value)} required>
                <option value="" disabled>-- select role --</option>
                {['employee', 'manager', ...(canAddHrAdmin ? ['hr_admin'] : [])].map((key) => (
                  <option key={key} value={key}>{ROLE_META[key].shortLabel}</option>
                ))}
              </select>
            </label>
          )}
          <div className="form-grid-2">
            <label>
              Designation
              <input value={designation} onChange={(e) => setDesignation(e.target.value)} required />
            </label>
            <label>
              Department
              <input
                list="hrms-dept-suggestions"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
              />
              <datalist id="hrms-dept-suggestions">
                {DEPT_SUGGESTIONS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </label>
          </div>
          <div className="form-grid-2">
            <label>
              City
              <select
                value={CITY_OPTIONS.includes(city) ? city : 'Gurugram'}
                onChange={(e) => {
                  setCity(e.target.value);
                  if (!isEditing) setLocation(`${e.target.value} Office`);
                }}
              >
                {CITY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Work Location
              <input value={location} onChange={(e) => setLocation(e.target.value)} required />
            </label>
          </div>
          <div className="form-grid-2">
            <label>
              Work Email
              <input
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Monthly Gross Salary (₹)
              <input
                type="number"
                min="0"
                value={salaryMonthly}
                onChange={(e) => setSalaryMonthly(e.target.value)}
                required
              />
            </label>
          </div>
          <div className="form-grid-2">
            <label>
              Employment Type
              <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)}>
                <option value="Full-Time Employee">Full-Time Employee</option>
                <option value="Contract / Worker">Contract / Worker</option>
                <option value="Intern / Trainee">Intern / Trainee</option>
              </select>
            </label>
            <label>
              Join Date
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
              />
            </label>
          </div>
          {(isEditing || eligibleManagers.length > 0) && (
            <div className="form-grid-2">
              {isEditing && (
                <label>
                  Attendance Status
                  <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="Present">Present</option>
                    <option value="Late">Late</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </label>
              )}
              {eligibleManagers.length > 0 && (
                <label>
                  Reporting Manager
                  <select value={reportingManagerId} onChange={(e) => setReportingManagerId(e.target.value)}>
                    <option value="">None</option>
                    {eligibleManagers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name} ({m.id})</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Employee Changes' : 'Create Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TemporaryPasswordModal({ login, onClose }) {
  return (
    <div className="modal-backdrop">
      <div className="modal-box" role="dialog" aria-labelledby="temp-password-title">
        <div className="modal-head">
          <div className="modal-title-wrap">
            <KeyRound size={18} className="txt-blue" />
            <h3 id="temp-password-title">Login for {login.name}</h3>
          </div>
        </div>
        <p>Give these details to {login.name} privately. The password is shown only once.</p>
        <dl className="pay-details temp-password">
          <div><dt>Employee code</dt><dd>{login.employeeCode}</dd></div>
          <div><dt>Temporary password</dt><dd>{login.temporaryPassword}</dd></div>
        </dl>
        <p className="muted-sm">They will be asked to set their own password at first login.</p>
        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onClose}>I have noted it</button>
        </div>
      </div>
    </div>
  );
}
