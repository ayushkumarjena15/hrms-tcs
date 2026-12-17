import React from 'react';
import { X, FileText, Lock, Smartphone } from 'lucide-react';
import { COMPANY } from '../../data/mockHrmsData';
import SecureDocumentGuard from '../common/SecureDocumentGuard';
import { HrmsBadgeIcon } from '../layout/BrandAssets';

export function PayslipModal({ payslip, persona, onClose, onDownloadToast }) {
  if (!payslip) return null;
  const totalEarnings = (payslip.earnings || []).reduce((s, e) => s + e.amount, 0);
  const totalDeductions = (payslip.deductions || []).reduce((s, d) => s + d.amount, 0);
  const netVal = payslip.netSalary ?? payslip.netPay ?? 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <FileText size={18} className="txt-blue" />
            <h3>Payslip — {payslip.month} (View Only)</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <SecureDocumentGuard
          title={`${payslip.month} Salary Slip`}
          employeeName={persona?.name || 'Ayush Kumar Jena'}
          employeeId={persona?.employeeId || persona?.id || 'EMP1001'}
          mobileVerified={false}
        >
          <div className="payslip-sheet">
            <div className="ps-header">
              <div className="ps-brand">
                <HrmsBadgeIcon variant="light" size={32} />
                <div>
                  <strong>{COMPANY.legalName}</strong>
                  <div className="ps-addr">{COMPANY.officeAddress}</div>
                </div>
              </div>
              <div className="ps-badge">Salary Slip · {payslip.month}</div>
            </div>

            <div className="ps-emp-grid">
              <div><span>Employee Name</span><strong>{persona?.name}</strong></div>
              <div><span>Employee ID</span><strong>{persona?.employeeId || persona?.id}</strong></div>
              <div><span>Designation</span><strong>{persona?.designation}</strong></div>
              <div><span>Department</span><strong>{persona?.department}</strong></div>
              <div><span>Paid Days</span><strong>{payslip.paidDays ?? 31} (LOP: {payslip.lopDays ?? 0})</strong></div>
              <div><span>Bank A/C</span><strong>{persona?.bank?.accountNumber || '916010016933078'}</strong></div>
            </div>

            <div className="ps-tables">
              <div>
                <h4>Earnings</h4>
                {(payslip.earnings || []).map((e) => (
                  <div key={e.label} className="ps-row">
                    <span>{e.label}</span>
                    <strong>₹ {e.amount.toLocaleString('en-IN')}.00</strong>
                  </div>
                ))}
                <div className="ps-row total">
                  <span>Total Earnings</span>
                  <strong>₹ {totalEarnings.toLocaleString('en-IN')}.00</strong>
                </div>
              </div>

              <div>
                <h4>Deductions</h4>
                {(payslip.deductions || []).map((d) => (
                  <div key={d.label} className="ps-row">
                    <span>{d.label}</span>
                    <strong>₹ {d.amount.toLocaleString('en-IN')}.00</strong>
                  </div>
                ))}
                <div className="ps-row total">
                  <span>Total Deductions</span>
                  <strong>₹ {totalDeductions.toLocaleString('en-IN')}.00</strong>
                </div>
              </div>
            </div>

            <div className="ps-net-banner">
              <span>Net Pay Credited</span>
              <strong>₹ {Number(netVal).toLocaleString('en-IN')}.00</strong>
            </div>
          </div>
        </SecureDocumentGuard>

        <div className="modal-actions">
          <span className="muted-sm" style={{ marginRight: 'auto' }}>
            <Lock size={13} style={{ verticalAlign: '-2px' }} /> Web downloads &amp; screenshots restricted.
          </span>
          <button
            type="button"
            className="btn-outline"
            onClick={() => onDownloadToast?.('Web downloads disabled. Open Trusent Mobile App to save your verified Payslip PDF.')}
          >
            <Smartphone size={14} /> Mobile App Download Only
          </button>
          <button type="button" className="btn-primary" onClick={onClose}>
            Done Viewing
          </button>
        </div>
      </div>
    </div>
  );
}

export function DocumentPreviewModal({ doc, persona, onClose, onDownloadToast }) {
  if (!doc) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <FileText size={18} className="txt-blue" />
            <h3>{doc.title || doc.name} (View Only)</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <SecureDocumentGuard
          title={doc.title || doc.name}
          employeeName={persona?.name || 'Ayush Kumar Jena'}
          employeeId={persona?.employeeId || persona?.id || 'EMP1001'}
          mobileVerified={false}
        >
          <div className="doc-preview-card">
            <div className="doc-preview-top">
              <HrmsBadgeIcon variant="light" size={28} />
              <div>
                <strong>{COMPANY.legalName}</strong>
                <div>Issued to: {persona?.name} ({persona?.employeeId || persona?.id})</div>
              </div>
            </div>
            <p className="doc-preview-meta">
              Document Type: <strong>{doc.type || doc.fileType || 'PDF'}</strong> · Category:{' '}
              <strong>{doc.category || 'Official Document'}</strong> · Size: <strong>{doc.size || '310 KB'}</strong> · Issued:{' '}
              <strong>{doc.date || doc.uploadedOn || 'Verified'}</strong>
            </p>
            <div className="doc-preview-mock">
              Verified Digital HR Record — Electronically signed by Human Resources, {COMPANY.legalName}.
              Web downloading, printing, and screenshot capture are blocked; offline PDF downloads are unlocked exclusively
              via the verified Trusent Mobile App.
            </div>
          </div>
        </SecureDocumentGuard>

        <div className="modal-actions">
          <button
            type="button"
            className="btn-outline"
            onClick={() => onDownloadToast?.('Web PDF download restricted. Use Trusent Mobile App.')}
          >
            <Smartphone size={14} /> Mobile App Download Only
          </button>
          <button type="button" className="btn-primary" onClick={onClose}>
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}
