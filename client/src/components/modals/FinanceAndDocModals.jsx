import React from 'react';
import { X, FileText, Lock, Smartphone } from 'lucide-react';
import { COMPANY } from '../../data/mockHrmsData';
import SecureDocumentGuard from '../common/SecureDocumentGuard';
import { HrmsBadgeIcon } from '../layout/BrandAssets';

export function DocumentPreviewModal({ doc, persona, activeCompany, onClose, onDownloadToast }) {
  if (!doc) return null;
  const company = activeCompany || COMPANY;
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
                <strong>{company.legalName}</strong>
                <div>Issued to: {persona?.name} ({persona?.employeeId || persona?.id})</div>
              </div>
            </div>
            <p className="doc-preview-meta">
              Document Type: <strong>{doc.type || doc.fileType || 'PDF'}</strong> · Category:{' '}
              <strong>{doc.category || 'Official Document'}</strong> · Size: <strong>{doc.size || '310 KB'}</strong> · Issued:{' '}
              <strong>{doc.date || doc.uploadedOn || 'Verified'}</strong>
              {doc.fileName ? (
                <>
                  {' '}· File: <strong>{doc.fileName}</strong>
                </>
              ) : null}
            </p>
            {doc.dataUrl?.startsWith('data:image/') ? (
              <div className="doc-preview-media-wrap">
                <img src={doc.dataUrl} alt={doc.title || doc.name} className="doc-preview-img" draggable={false} />
              </div>
            ) : doc.dataUrl?.startsWith('data:application/pdf') ? (
              <div className="doc-preview-media-wrap">
                <iframe
                  src={`${doc.dataUrl}#toolbar=0&navpanes=0`}
                  title={doc.title || doc.name}
                  className="doc-preview-frame"
                />
              </div>
            ) : (
              <div className="doc-preview-mock">
                Verified Digital HR Record — Electronically signed by Human Resources, {company.legalName}.
                Web downloading, printing, and screenshot capture are blocked; offline PDF downloads are unlocked exclusively
                via the verified Mobile App.
              </div>
            )}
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
