import React, { useState } from 'react';
import {
  Award,
  Cake,
  CheckCircle2,
  Droplets,
  Lock,
  PhoneCall,
  QrCode,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { EmployeeAvatar, HrmsBadgeIcon, QrCodeSvg } from '../../components/layout/BrandAssets';
import { COMPANY, EMPLOYEE_PROFILE } from '../../data/mockHrmsData';
import { holidayType, holidayWeekday } from '../../utils/holidays';

export function DigitalIdView({
  persona,
  activeCompany,
  mobileVerified = false,
  onVerifyMobileDevice,
  onShowToast,
}) {
  const company = activeCompany || COMPANY;
  const empId = persona.employeeId || persona.id || EMPLOYEE_PROFILE.empId;

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Digital Employee ID Card &amp; Mobile App</h2>
          <p>Official digital verification card for {company.legalName} — View-Only on Web.</p>
        </div>
        <div className="module-actions-row">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onVerifyMobileDevice?.()}
          >
            <Smartphone size={15} />{' '}
            {mobileVerified ? 'Mobile App Verified ✓' : 'Scan QR to Verify Mobile App'}
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() =>
              onShowToast?.('Web export disabled. Open Trusent Mobile App to save your offline Digital ID.', 'info')
            }
          >
            <Lock size={14} /> View-Only on Web
          </button>
        </div>
      </div>

      <div className="id-showcase-grid no-print">
        <div className="digital-id-shell large">
          <div className="id-top-strip">
            <HrmsBadgeIcon variant="dark" size={34} />
            <div className="id-company">
              <span className="id-comp-name">{company.name}</span>
              <span className="id-comp-sub">
                {mobileVerified ? 'Verified Mobile App Credential' : 'Scan QR for Mobile App Sync'}
              </span>
            </div>
          </div>
          <div className="id-inner-white">
            <div className="id-bio-row">
              <div className="id-photo-stage-wrap">
                <EmployeeAvatar persona={persona} size={104} popOut />
              </div>
              <div className="id-bio-fields">
                <div className="id-emp-name">{persona.name}</div>
                <div className="id-field-pair">
                  <div>
                    <div className="id-field-lbl">Employee ID</div>
                    <div className="id-field-val">{empId}</div>
                  </div>
                  <div>
                    <div className="id-field-lbl">Join Date</div>
                    <div className="id-field-val">{persona.dateOfJoining || persona.dojDisplay || persona.joiningDate || 'Not entered'}</div>
                  </div>
                </div>
                <div className="id-field-lbl">Designation</div>
                <div className="id-field-val">{persona.designation}</div>
                <div className="id-field-lbl">Department</div>
                <div className="id-field-val">{persona.department}</div>
              </div>
            </div>

            <div className="id-vitals-bar">
              <span className="id-vital-pill emergency">
                <PhoneCall size={12} /> Emergency: {persona.emergencyNumber || EMPLOYEE_PROFILE.emergencyNumber}
              </span>
              <span className="id-vital-pill blood">
                <Droplets size={12} /> Blood Group: {persona.bloodGroup || EMPLOYEE_PROFILE.bloodGroup}
              </span>
            </div>

            <div className="id-qr-row">
              <QrCodeSvg size={54} code={empId} />
              <div className="id-qr-meta">
                <strong>
                  <QrCode size={13} style={{ verticalAlign: '-2px' }} /> Scan for Mobile Verification
                </strong>
                <span>{mobileVerified ? 'Authorized on Trusent Mobile App' : 'Tap Verify above after scanning'}</span>
              </div>
            </div>
          </div>
          <div className="id-bottom-valid">Valid Till : {persona.validTill || 'Dec 2028'}</div>
        </div>

        <div className="hrms-card">
          <div className="card-head">
            <h3>Office, Emergency &amp; Security Details</h3>
          </div>
          <div className="kv-grid">
            <div>
              <span>Work Location</span>
              <strong>{persona.workLocation || EMPLOYEE_PROFILE.location}</strong>
            </div>
            <div>
              <span>Office Address</span>
              <strong>{company.officeAddress}</strong>
            </div>
            <div>
              <span>Emergency Number (Dedicated)</span>
              <strong>{persona.emergencyNumber || EMPLOYEE_PROFILE.emergencyNumber}</strong>
            </div>
            <div>
              <span>Blood Group (Separate)</span>
              <strong className="txt-red">{persona.bloodGroup || EMPLOYEE_PROFILE.bloodGroup}</strong>
            </div>
            <div>
              <span>Reporting Manager</span>
              <strong>{EMPLOYEE_PROFILE.reportingManager}</strong>
            </div>
            <div>
              <span>Join Date</span>
              <strong>{persona.dateOfJoining || persona.dojDisplay || persona.joiningDate || 'Not entered'}</strong>
            </div>
            <div>
              <span>Mobile Application Sync</span>
              <strong className={mobileVerified ? 'txt-green' : 'txt-amber'}>
                {mobileVerified ? 'Verified Device ✓ (App Downloads Ready)' : 'Pending Mobile QR Scan'}
              </strong>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <button type="button" className="btn-primary" onClick={() => onVerifyMobileDevice?.()}>
              <CheckCircle2 size={15} /> Complete Mobile Verification
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CelebrationsView({ celebrations = [], onWish }) {
  const [filter, setFilter] = useState('All');

  const filtered = celebrations.filter((c) => {
    if (filter === 'Manager') return c.isManager;
    if (filter === 'Reportees') return !c.isManager;
    return true;
  });

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Team Celebrations — Manager &amp; Reportees</h2>
          <p>Birthdays and work milestones for your Reporting Manager and reporting peers.</p>
        </div>
        <div className="tab-pills">
          {['All', 'Manager', 'Reportees'].map((t) => (
            <button key={t} type="button" className={filter === t ? 'active' : ''} onClick={() => setFilter(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="three-col-grid">
        {filtered.map((cel) => (
          <div key={cel.id} className={`hrms-card ${cel.isManager ? 'celebration-item manager-highlight' : ''}`}>
            <div className="cel-top">
              <span className="cel-badge">
                {cel.isManager ? <UserCheck size={14} /> : cel.category.includes('Birthday') ? <Cake size={14} /> : <Award size={14} />}
                {cel.category}
              </span>
              <span className="pill-blue-soft">{cel.date}</span>
            </div>
            <h3 style={{ margin: '10px 0 4px' }}>{cel.name}</h3>
            <p className="muted" style={{ marginBottom: 14 }}>{cel.role}</p>
            <button
              type="button"
              className={cel.wished ? 'btn-outline' : 'btn-primary'}
              onClick={() => onWish(cel.id)}
              disabled={cel.wished}
            >
              {cel.wished ? 'Wishes Sent ✓' : 'Send Birthday / Milestone Wishes'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HolidayCalendarView({ holidays = [] }) {
  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Holiday Calendar (2026–2027)</h2>
          <p>Official holidays by location, optional holidays, and professional days when the office stays open.</p>
        </div>
      </div>
      <div className="hrms-card">
        <div className="table-scroll-wrap">
          <table className="hrms-table">
            <thead>
              <tr><th>Holiday</th><th>Date</th><th>City</th><th>Type</th><th>Govt Clause</th></tr>
            </thead>
            <tbody>
              {holidays.map((h) => (
                <tr key={h.id}>
                  <td><strong>{h.name}</strong></td>
                  <td>{h.date}<small className="muted-xs"> {holidayWeekday(h)}</small></td>
                  <td><span className="pill-blue-soft">{h.city || 'All Cities'}</span></td>
                  <td><span className={holidayType(h).pill}>{holidayType(h).label}</span></td>
                  <td>{h.govtClause}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
