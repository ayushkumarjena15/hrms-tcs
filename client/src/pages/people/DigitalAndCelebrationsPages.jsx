import React, { useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  Heart,
  Lock,
  PhoneCall,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { COMPANY, EMPLOYEE_PROFILE } from '../../data/mockHrmsData';
import { BrandLogo, EmployeeAvatar, HolidayIcon, QrCodeGraphic } from '../../components/layout/BrandAssets';

export function DigitalIdView({ persona, mobileVerified = false, onVerifyMobileDevice, onShowToast }) {
  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Digital Employee ID Card &amp; Mobile App Verification</h2>
          <p>
            Official Trusent employee identity with Mobile App QR verification. Web download and screenshots are restricted;
            authorized PDF export is mobile-app only.
          </p>
        </div>
        <div className="module-actions-row">
          <button
            type="button"
            className={mobileVerified ? 'btn-outline' : 'btn-primary'}
            onClick={() => onVerifyMobileDevice?.()}
          >
            <Smartphone size={15} />{' '}
            {mobileVerified ? 'Mobile App Device Verified' : 'Scan QR to Verify Mobile App'}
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

      <div className="id-card-showcase no-print">
        <div className="id-card-front">
          <div className="id-front-top">
            <BrandLogo size="sm" />
            <span className="id-status-pill">ACTIVE STAFF</span>
          </div>

          <div className="id-front-body">
            <EmployeeAvatar persona={persona} size={88} animated popOut />
            <h3>{persona.name}</h3>
            <p className="id-desig">{persona.designation}</p>
            <span className="id-dept-pill">{persona.department}</span>

            <div className="id-vital-separate">
              <div className="id-vital-card blood">
                <Droplets size={14} />
                <span>Blood Group</span>
                <strong>{persona.bloodGroup || EMPLOYEE_PROFILE.bloodGroup}</strong>
              </div>
              <div className="id-vital-card emergency">
                <PhoneCall size={14} />
                <span>Emergency No.</span>
                <strong>{persona.emergencyNumber || EMPLOYEE_PROFILE.emergencyNumber}</strong>
              </div>
            </div>

            <div className="id-meta-grid">
              <div>
                <span>Employee Code</span>
                <strong>{persona.employeeId || EMPLOYEE_PROFILE.empId}</strong>
              </div>
              <div>
                <span>Valid Thru</span>
                <strong>{EMPLOYEE_PROFILE.validUpto}</strong>
              </div>
              <div>
                <span>Joining Date</span>
                <strong>{EMPLOYEE_PROFILE.dateOfJoining}</strong>
              </div>
              <div>
                <span>Mobile Status</span>
                <strong>{mobileVerified ? 'Verified Device' : 'Scan Required'}</strong>
              </div>
            </div>
          </div>

          <div className="id-front-foot">
            <span>{COMPANY.name}</span>
          </div>
        </div>

        <div className="id-card-back">
          <h4>
            <QrCode size={16} /> Mobile App Verification &amp; Access QR
          </h4>
          <QrCodeGraphic size={156} />
          <p className="id-scan-caption">
            Scan using the Trusent Mobile App for office gate check-in, emergency contacts, and offline ID download
            (web downloads strictly disabled).
          </p>

          <div className="id-back-details">
            <div>
              <strong>Registered Office:</strong> {EMPLOYEE_PROFILE.location}
            </div>
            <div>
              <strong>Reporting Manager:</strong> {EMPLOYEE_PROFILE.reportingManager}
            </div>
            <div>
              <strong>Emergency Contact:</strong> {EMPLOYEE_PROFILE.emergencyContact} (
              {persona.emergencyNumber || EMPLOYEE_PROFILE.emergencyNumber})
            </div>
            <div>
              <strong>Blood Group:</strong> {persona.bloodGroup || EMPLOYEE_PROFILE.bloodGroup}
            </div>
          </div>

          <button
            type="button"
            className="btn-primary btn-full"
            onClick={() => onVerifyMobileDevice?.()}
          >
            <CheckCircle2 size={15} /> Simulate Mobile App QR Verification
          </button>
        </div>
      </div>
    </div>
  );
}

export function CelebrationsView({ celebrations = [], holidays = [], onWish }) {
  const [filter, setFilter] = useState('All');

  const filteredCelebs = celebrations.filter((c) => {
    if (filter === 'Manager') return c.isManager;
    if (filter === 'Reportees') return !c.isManager;
    return true;
  });

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Celebrations — Manager &amp; Reportees Birthdays</h2>
          <p>Celebrate your Reporting Manager and team reportees’ birthdays and milestones.</p>
        </div>
        <div className="module-actions-row">
          {['All', 'Manager', 'Reportees'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={filter === tab ? 'btn-primary btn-sm-pad' : 'btn-outline btn-sm'}
              onClick={() => setFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="celeb-full-grid">
        {filteredCelebs.map((c) => (
          <div key={c.id} className={`hrms-card celeb-full-card ${c.isManager ? 'is-manager-card' : ''}`}>
            <div className="celeb-badge-line">
              <span className={c.isManager ? 'pill-blue-soft' : 'pill-green-soft'}>
                {c.isManager ? <UserCheck size={12} /> : <Sparkles size={12} />} {c.category}
              </span>
              <span className="pill-amber">{c.date}</span>
            </div>
            <div className="celeb-avatar lg" style={{ background: c.color }}>
              {c.initials}
            </div>
            <h4>{c.name}</h4>
            <p className="muted-sm">{c.role}</p>
            <span className="pill-slate">{c.event}</span>
            <div className="celeb-meta-row">
              <span>Reporting Line: {c.reportingTo}</span>
            </div>
            <button
              type="button"
              className={c.wished ? 'btn-outline btn-full' : 'btn-primary btn-full'}
              disabled={c.wished}
              onClick={() => onWish(c.id)}
            >
              <Heart size={14} /> {c.wished ? 'Wishes Sent!' : 'Send Birthday / Milestone Wishes'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HolidayCalendarView({ holidays = [] }) {
  const [typeFilter, setTypeFilter] = useState('All');

  const filtered = holidays.filter((h) => typeFilter === 'All' || h.type === typeFilter);

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Holiday Calendar 2026–2027</h2>
          <p>Fixed vs Optional company holidays with Central/State Labour Act classification and city coverage.</p>
        </div>
        <div className="module-actions-row">
          <span className="legend-dot-pill fixed">Fixed Holiday</span>
          <span className="legend-dot-pill optional">Optional Holiday</span>
          {['All', 'Fixed', 'Optional'].map((t) => (
            <button
              key={t}
              type="button"
              className={typeFilter === t ? 'btn-primary btn-sm-pad' : 'btn-outline btn-sm'}
              onClick={() => setTypeFilter(t)}
            >
              {t} ({t === 'All' ? holidays.length : holidays.filter((x) => x.type === t).length})
            </button>
          ))}
        </div>
      </div>

      <div className="holiday-cards-grid">
        {filtered.map((h) => (
          <div key={h.id} className={`hrms-card holiday-full-card ${h.type === 'Optional' ? 'hol-optional' : 'hol-fixed'}`}>
            <HolidayIcon type={h.icon} size={28} />
            <div className="holiday-full-info">
              <div className="holiday-full-date">{h.date}</div>
              <h4>{h.name}</h4>
              <div className="holiday-full-badges">
                <span className={h.type === 'Optional' ? 'pill-amber' : 'pill-green-soft'}>{h.type || 'Fixed'}</span>
                <span className="pill-blue-soft">{h.city || 'All Cities'}</span>
              </div>
              <small className="muted-xs">{h.govtClause || 'Central / State'}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
