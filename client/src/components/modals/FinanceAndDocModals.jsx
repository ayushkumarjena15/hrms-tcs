import React from 'react';
import { X, FileText, Lock, Smartphone } from 'lucide-react';
import { COMPANY } from '../../data/company';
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
          employeeName={persona?.name}
          employeeId={persona?.employeeId || persona?.id}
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
              <strong>{doc.category || 'Others'}</strong> · Size: <strong>{doc.size || 'Not known'}</strong> · Uploaded:{' '}
              <strong>{doc.date || doc.uploadedOn || 'Not known'}</strong>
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
                No preview for this file. Pictures and PDF files up to 400 KB can be opened here.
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
