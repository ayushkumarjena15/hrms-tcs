import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { hrmsApi } from '../../api/hrmsApi';

/** Shows an uploaded proof or certificate. Anything passed as children appears below it. */
export default function PayrollFileViewer({ title, employeeId, taxYear, claim, onClose, children }) {
  const [view, setView] = useState({ state: 'loading' });

  useEffect(() => {
    let ignore = false;
    let url = '';
    hrmsApi
      .getPayrollFile(employeeId, taxYear, claim)
      .then(async ({ file, fileName }) => {
        const blob = await (await fetch(file)).blob();
        if (ignore) return;
        url = URL.createObjectURL(blob);
        setView({ state: 'ready', url, fileName, isPdf: blob.type === 'application/pdf' });
      })
      .catch((err) => !ignore && setView({ state: 'error', message: err.message }));
    return () => {
      ignore = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [employeeId, taxYear, claim]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box ticket-picture pay-file" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="icon-btn-sm" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        {view.state === 'loading' && <div className="admin-empty-box">Opening the file...</div>}
        {view.state === 'error' && <div className="admin-empty-box">{view.message}</div>}
        {view.state === 'ready' && (
          <div className="pay-file-view">
            {view.isPdf ? <iframe src={view.url} title={view.fileName} /> : <img src={view.url} alt={view.fileName} />}
          </div>
        )}
        {view.isPdf && <a className="card-link" href={view.url} target="_blank" rel="noopener">Open the PDF in a new tab</a>}
        {view.state === 'ready' && children}
      </div>
    </div>
  );
}
