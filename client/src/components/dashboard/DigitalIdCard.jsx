import React from 'react';
import {
  CheckCircle2,
  Droplets,
  PhoneCall,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { COMPANY, EMPLOYEE_PROFILE } from '../../data/mockHrmsData';
import { EmployeeAvatar, HrmsBadgeIcon, QrCodeSvg } from '../layout/BrandAssets';

function resolveCardSummary(persona) {
  return {
    empIdDisplay: persona?.employeeId || persona?.id || EMPLOYEE_PROFILE.empId,
    joinDate: persona?.dateOfJoining || persona?.dojDisplay || persona?.joiningDate || 'Not entered',
    emergencyNumber: persona?.emergencyNumber || EMPLOYEE_PROFILE.emergencyNumber,
    bloodGroup: persona?.bloodGroup || EMPLOYEE_PROFILE.bloodGroup,
  };
}

/** Reusable Digital Employee ID card shown on Employee, Reporting Manager, and HR dashboards. */
export function DigitalIdCard({
  persona,
  activeCompany,
  mobileVerified = false,
  onNavigate,
  onOpenQrModal,
}) {
  const company = activeCompany || COMPANY;
  const { empIdDisplay, joinDate, emergencyNumber, bloodGroup } = resolveCardSummary(persona);

  return (
    <div className="hrms-card id-wrapper-card">
      <div className="card-head">
        <h3>Digital ID Card</h3>
        <button type="button" className="card-link" onClick={() => onNavigate?.('digital-id')}>
          Mobile App
        </button>
      </div>

      <div className="digital-id-shell">
        <div className="id-top-strip">
          <HrmsBadgeIcon variant="dark" size={22} />
          <div className="id-company">
            <span className="id-comp-name">{company.name}</span>
            <span className="id-comp-sub">
              {mobileVerified ? 'Mobile App Verified ✓' : 'Scan QR for Mobile App'}
            </span>
          </div>
        </div>

        <div className="id-inner-white">
          <div className="id-bio-row">
            <div className="id-photo-stage-wrap">
              <EmployeeAvatar persona={persona} size={82} popOut />
            </div>
            <div className="id-bio-fields">
              <div className="id-emp-name">{persona?.name}</div>
              <div className="id-field-pair">
                <div className="id-field">
                  <div className="id-field-lbl">Employee ID</div>
                  <div className="id-field-val">{empIdDisplay}</div>
                </div>
                <div className="id-field">
                  <div className="id-field-lbl">Join Date</div>
                  <div className="id-field-val">{joinDate}</div>
                </div>
              </div>
              <div className="id-field">
                <div className="id-field-lbl">Designation</div>
                <div className="id-field-val">{persona?.designation}</div>
              </div>
              <div className="id-field">
                <div className="id-field-lbl">Department</div>
                <div className="id-field-val">{persona?.department}</div>
              </div>
            </div>
          </div>

          <div className="id-vitals-bar">
            <span className="id-vital-pill emergency">
              <PhoneCall size={11} /> Emg: {emergencyNumber}
            </span>
            <span className="id-vital-pill blood">
              <Droplets size={11} /> Blood: {bloodGroup}
            </span>
          </div>

          <button
            type="button"
            className="id-qr-row id-qr-clickable"
            onClick={() => onOpenQrModal?.()}
            title="Scan Employee Card for Mobile Verification"
          >
            <QrCodeSvg size={32} code={empIdDisplay} />
            <div className="id-qr-meta">
              <strong>
                <QrCode size={12} /> Scan Mobile QR
              </strong>
              <span>{mobileVerified ? 'Device Linked · App Enabled' : 'Verify Mobile Application'}</span>
            </div>
          </button>
        </div>

        <div className="id-bottom-valid">Valid Till : {persona?.validTill || 'Dec 2028'}</div>
      </div>

      <div className="card-foot-center">
        <button type="button" className="card-link" onClick={() => onNavigate?.('digital-id')}>
          Open Digital ID &amp; QR
        </button>
      </div>
    </div>
  );
}

/** Mobile application QR verification modal shared across dashboards. */
export function MobileQrModal({
  open = false,
  persona,
  activeCompany,
  onClose,
  onVerifyMobileDevice,
}) {
  if (!open) return null;

  const company = activeCompany || COMPANY;
  const { empIdDisplay, joinDate, emergencyNumber, bloodGroup } = resolveCardSummary(persona);

  return (
    <div className="modal-backdrop" onClick={() => onClose?.()}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <Smartphone size={18} className="txt-blue" />
            <h3>Mobile Application &amp; QR Verification</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={() => onClose?.()}>
            <X size={16} />
          </button>
        </div>
        <div className="mobile-scan-modal-body">
          <QrCodeSvg size={142} code={empIdDisplay} />
          <div className="mobile-scan-details">
            <strong>Scan with {company.shortName || 'Trusent'} Mobile App</strong>
            <p className="muted-sm">
              Employee: <b>{persona?.name}</b> ({empIdDisplay})<br />
              Join Date: <b>{joinDate}</b><br />
              Emergency: <b>{emergencyNumber}</b> · Blood: <b>{bloodGroup}</b>
            </p>
            <div className="mobile-scan-security-note">
              <ShieldCheck size={15} />
              <span>
                Links your verified smartphone for offline Payslip &amp; ID PDF downloads (strictly blocked on web).
              </span>
            </div>
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn-outline" onClick={() => onClose?.()}>
            Close
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onVerifyMobileDevice?.();
              onClose?.();
            }}
          >
            <CheckCircle2 size={15} /> Complete Mobile QR Verification
          </button>
        </div>
      </div>
    </div>
  );
}
