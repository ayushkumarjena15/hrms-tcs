import React from 'react';
import { X, FileText, Lock, Smartphone } from 'lucide-react';
import SecureDocumentGuard from '../common/SecureDocumentGuard';

function formatINR(num) {
  return `₹ ${Number(num || 0).toLocaleString('en-IN')}.00`;
}

export function PayslipModal({ payslip, persona, onClose, onDownloadToast }) {
  if (!payslip) return null;
  const totalEarnings = (payslip.earnings || []).reduce((s, e) => s + e.amount, 0);
  const totalDeductions = (payslip.deductions || []).reduce((s, d) => s + d.amount, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>
            <FileText size={18} /> Salary Payslip — {payslip.month} (View Only)
          </h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <SecureDocumentGuard
          title={`${payslip.month} Salary Statement`}
          employeeName={persona?.name || 'Ayush Kumar Jena'}
          employeeId={persona?.employeeId || 'EMP1001'}
          mobileVerified={false}
        >
          <div className="payslip-sheet">
            <div className="payslip-company">
              <div>
                <strong>Trusent Consulting Pvt Ltd</strong>
                <span>Cyberhub Tower B, Gurugram, Haryana</span>
              </div>
              <div className="payslip-meta">
                <span>Pay Date: {payslip.payDate}</span>
                <span>Employee: {persona?.name} ({persona?.employeeId})</span>
              </div>
            </div>

            <div className="payslip-cols">
              <div>
                <h4>Earnings</h4>
                {(payslip.earnings || []).map((e) => (
                  <div key={e.label} className="ps-row">
                    <span>{e.label}</span>
                    <strong>{formatINR(e.amount)}</strong>
                  </div>
                ))}
                <div className="ps-row ps-total">
                  <span>Gross Earnings</span>
                  <strong>{formatINR(totalEarnings)}</strong>
                </div>
              </div>
              <div>
                <h4>Deductions</h4>
                {(payslip.deductions || []).map((d) => (
                  <div key={d.label} className="ps-row">
                    <span>{d.label}</span>
                    <strong>{formatINR(d.amount)}</strong>
                  </div>
                ))}
                <div className="ps-row ps-total">
                  <span>Total Deductions</span>
                  <strong>{formatINR(totalDeductions)}</strong>
                </div>
              </div>
            </div>

            <div className="payslip-net-banner">
              <span>Net Credited Pay</span>
              <strong>{formatINR(payslip.netPay)}</strong>
            </div>
          </div>
        </SecureDocumentGuard>

        <div className="modal-foot">
          <span className="muted-sm">
            <Lock size={13} style={{ verticalAlign: '-2px' }} /> Web downloads &amp; screenshots restricted.
          </span>
          <button
            type="button"
            className="btn-outline"
            onClick={() => onDownloadToast?.('Web downloads disabled. Open Trusent Mobile App to download verified Payslip PDF.')}
          >
            <Smartphone size={14} /> Mobile App Only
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
      <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>
            <FileText size={18} /> {doc.title || doc.name} (View Only)
          </h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <SecureDocumentGuard
          title={doc.title || doc.name}
          employeeName={persona?.name || 'Ayush Kumar Jena'}
          employeeId={persona?.employeeId || 'EMP1001'}
          mobileVerified={false}
        >
          <div className="doc-preview-box">
            <div className="doc-preview-badge">{doc.type || doc.fileType || 'PDF'} · {doc.size || '320 KB'}</div>
            <h4>{doc.title || doc.name}</h4>
            <p className="muted-sm">
              Issued for {persona?.name || 'Employee'} ({persona?.employeeId || 'EMP1001'}) · Uploaded {doc.date || doc.uploadedOn || 'Verified Record'}
            </p>
            <div className="doc-preview-sheet">
              <p><strong>Issuing Authority:</strong> Trusent Consulting Pvt Ltd — Human Resources &amp; Compliance</p>
              <p><strong>Category:</strong> {doc.category || 'Official Document'}</p>
              <p><strong>Security Classification:</strong> Internal Confidential · Web Export Blocked</p>
              <p>
                This statutory/HR record is rendered inside an encrypted View-Only container with dynamic user watermarking.
                Downloading, printing, or screen capturing from a web browser is strictly disabled. Use the verified
                Trusent Mobile Application for offline authorized downloads.
              </p>
            </div>
          </div>
        </SecureDocumentGuard>

        <div className="modal-foot">
          <button
            type="button"
            className="btn-outline"
            onClick={() => onDownloadToast?.('PDF download is restricted on Web. Use Trusent Mobile App.')}
          >
            <Smartphone size={14} /> Download on Mobile App Only
          </button>
          <button type="button" className="btn-primary" onClick={onClose}>
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}
