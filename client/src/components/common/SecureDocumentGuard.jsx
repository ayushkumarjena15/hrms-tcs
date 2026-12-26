import React, { useEffect, useState } from 'react';
import { Download, Eye, Lock, ShieldAlert, Smartphone } from 'lucide-react';

/** With onDownload the document gets a Download PDF button. downloadFrom names a month that has not begun yet. */
export default function SecureDocumentGuard({
  title = 'Confidential Document',
  employeeName = '',
  employeeId = '',
  mobileVerified = false,
  onDownload,
  downloadBusy = false,
  downloadFrom = '',
  children,
}) {
  const [privacyShield, setPrivacyShield] = useState(false);
  const [shieldReason, setShieldReason] = useState('');

  useEffect(() => {
    const activateShield = (reason) => {
      setShieldReason(reason);
      setPrivacyShield(true);
    };

    const handleKeyDown = (e) => {
      const key = String(e.key || '').toLowerCase();
      const isModifier = e.ctrlKey || e.metaKey;
      if (
        e.key === 'PrintScreen' ||
        (isModifier && (key === 'p' || key === 's' || key === 'u')) ||
        (e.metaKey && e.shiftKey && (key === 's' || key === '3' || key === '4' || key === '5')) ||
        (e.ctrlKey && e.shiftKey && key === 's')
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('Protected Document — Capture Disabled on Web').catch(() => {});
        }
        activateShield('Screenshots and browser printing are restricted on the web portal.');
      }
    };

    const handleBlur = () => {
      activateShield('Window focus changed — document masked against external capture tools.');
    };

    const handleVisibility = () => {
      if (document.hidden) {
        activateShield('Tab hidden — content masked for confidentiality.');
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const person = `${employeeName} (${employeeId})`;
  const watermarkText = onDownload ? `CONFIDENTIAL · ${person}` : `VIEW ONLY · ${person} · NO WEB DOWNLOAD`;

  return (
    <div className="secure-doc-shell">
      <div className="secure-doc-banner">
        <div className="secure-doc-banner-left">
          <Lock size={14} />
          <span>
            {onDownload ? <strong>{title}</strong> : <><strong>View-Only Protected Mode</strong> · {title} · Screenshot &amp; Web Download Disabled</>}
          </span>
        </div>
        {onDownload ? (
          <button type="button" className="secure-download" disabled={downloadBusy || Boolean(downloadFrom)} onClick={onDownload}>
            <Download size={14} /> {downloadFrom ? `Download from ${downloadFrom}` : downloadBusy ? 'Making the PDF...' : 'Download PDF'}
          </button>
        ) : (
          <span className={`secure-mobile-pill ${mobileVerified ? 'verified' : ''}`}>
            <Smartphone size={13} />
            {mobileVerified
              ? 'Mobile App Verified (Downloads Allowed on Mobile App Only)'
              : 'Downloads Enabled Only via Verified Mobile App'}
          </span>
        )}
      </div>

      <div
        className="secure-doc-viewport no-print"
        onContextMenu={(e) => {
          e.preventDefault();
          setShieldReason('Right-click context menu & Save As are blocked on View-Only documents.');
          setPrivacyShield(true);
        }}
        onCopy={(e) => e.preventDefault()}
        onCut={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      >
        <div className="secure-watermark-layer" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="secure-watermark-row">
              {watermarkText} &nbsp;&bull;&nbsp; {watermarkText}
            </div>
          ))}
        </div>

        <div className={privacyShield ? 'secure-doc-blurred' : 'secure-doc-content'}>{children}</div>

        {privacyShield && (
          <div className="secure-privacy-curtain">
            <ShieldAlert size={28} />
            <strong>Screen Capture &amp; Export Restricted</strong>
            <p>{shieldReason}</p>
            <button type="button" className="btn-primary btn-xs-pad" onClick={() => setPrivacyShield(false)}>
              <Eye size={14} /> Resume View-Only Preview
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
