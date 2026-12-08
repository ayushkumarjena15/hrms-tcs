import React from 'react';
import { X, FileText, Download, Printer } from 'lucide-react';
import { COMPANY } from '../../data/mockHrmsData';
import { HrmsBadgeIcon } from '../layout/BrandAssets';

export function PayslipModal({ payslip, persona, onClose, onDownloadToast }) {
  if (!payslip) return null;
  const totalEarnings = payslip.earnings.reduce((s, e) => s + e.amount, 0);
  const totalDeductions = payslip.deductions.reduce((s, d) => s + d.amount, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <FileText size={18} className="txt-blue" />
            <h3>Payslip — {payslip.month}</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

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
            <div><span>Employee Name</span><strong>{persona.name}</strong></div>
            <div><span>Employee ID</span><strong>{persona.id}</strong></div>
            <div><span>Designation</span><strong>{persona.designation}</strong></div>
            <div><span>Department</span><strong>{persona.department}</strong></div>
            <div><span>Paid Days</span><strong>{payslip.paidDays} (LOP: {payslip.lopDays})</strong></div>
            <div><span>Bank A/C</span><strong>{persona.bank.accountNumber}</strong></div>
          </div>

          <div className="ps-tables">
            <div>
              <h4>Earnings</h4>
              {payslip.earnings.map((e) => (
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
              {payslip.deductions.map((d) => (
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
            <strong>₹ {payslip.netSalary.toLocaleString('en-IN')}.00</strong>
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-outline" onClick={() => window.print()}>
            <Printer size={14} /> Print
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onDownloadToast(`Downloaded ${payslip.month} Payslip PDF`);
              onClose();
            }}
          >
            <Download size={14} /> Download PDF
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
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <FileText size={18} className="txt-blue" />
            <h3>{doc.title}</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="doc-preview-card">
          <div className="doc-preview-top">
            <HrmsBadgeIcon variant="light" size={28} />
            <div>
              <strong>{COMPANY.legalName}</strong>
              <div>Issued to: {persona.name} ({persona.id})</div>
            </div>
          </div>
          <p className="doc-preview-meta">
            Document Type: <strong>{doc.type}</strong> · Category: <strong>{doc.category}</strong> · Size: <strong>{doc.size}</strong> · Issued: <strong>{doc.date}</strong>
          </p>
          <div className="doc-preview-mock">
            Verified Digital HR Record — Electronically signed by Human Resources, {COMPANY.legalName}.
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn-outline" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onDownloadToast(`Downloaded ${doc.title}.${doc.type.toLowerCase()}`);
              onClose();
            }}
          >
            <Download size={14} /> Download File
          </button>
        </div>
      </div>
    </div>
  );
}
