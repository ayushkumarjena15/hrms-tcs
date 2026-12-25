import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  Upload,
  Users,
  Clock,
} from 'lucide-react';
import SecureDocumentGuard from '../common/SecureDocumentGuard';
import { isAdminRole } from '../../data/demoAccounts';
import { PolicyIcon, getPolicyCategoryClass } from '../../pages/policies/PolicyCenter';

export function PolicyModal({
  policy,
  personaKey = 'employee',
  currentEmployeeId = 'EMP1001',
  employees = [],
  onToggleAcknowledge,
  onDownloadToast,
  onClose,
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setConfirmed(false);
    setSubmitting(false);
  }, [policy?.id]);

  if (!policy) return null;
  const ackList = policy.acknowledgedBy || [];
  const mustConfirm = !isAdminRole(personaKey) && Boolean(onToggleAcknowledge);
  const isAck = ackList.includes(currentEmployeeId);
  const catCls = getPolicyCategoryClass(policy.category);
  const ackEmployees = employees.filter((e) => ackList.includes(e.id));

  const handleVerifyRead = async () => {
    if (!confirmed || submitting) return;
    setSubmitting(true);
    try {
      await onToggleAcknowledge(policy.id, true);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-box-md" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <span className={`policy-ico-box sm ${catCls}`}>
              <PolicyIcon iconKey={policy.iconKey} size={16} />
            </span>
            <h3>{policy.title}</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="policy-modal-body">
          <SecureDocumentGuard
            title={policy.title}
            employeeName={personaKey}
            employeeId={currentEmployeeId}
            mobileVerified={false}
          >
            <div className="policy-modal-badges">
              <span className={`policy-cat-badge ${catCls}`}>{policy.category}</span>
              {policy.isNew && <span className="policy-new-tag">New</span>}
              <span className="pill-muted">Updated: {policy.updated}</span>
            </div>

            <p className="policy-summary">{policy.summary}</p>
            <ul className="policy-points">
              {(policy.points || []).map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>

            {policy.pdfName && (
              <div className="policy-modal-pdf-bar">
                <div className="policy-pdf-info">
                  <FileText size={16} className="txt-blue" />
                  <div>
                    <strong>{policy.pdfName}</strong>
                    <span>Official Policy Document (View-Only · Mobile Download Only)</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-outline btn-xs"
                  onClick={() => onDownloadToast?.('Web PDF download restricted. Open Trusent Mobile App to save offline.')}
                >
                  <Smartphone size={13} /> Mobile App Only
                </button>
              </div>
            )}
          </SecureDocumentGuard>

          {isAdminRole(personaKey) && employees.length > 0 && (
            <div className="policy-modal-ack-box">
              <div className="policy-ack-summary">
                <Users size={14} className="txt-blue" />
                <span>
                  Acknowledged by <strong>{ackEmployees.length}</strong> of{' '}
                  <strong>{employees.length}</strong> employees
                </span>
              </div>
              <div className="policy-ack-pills">
                {employees.map((emp) => {
                  const done = ackList.includes(emp.id);
                  return (
                    <span key={emp.id} className={done ? 'pill-green' : 'pill-muted'}>
                      {done ? '✓ ' : '⏳ '}
                      {emp.name}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {mustConfirm && isAck && (
          <p className="policy-confirm is-read">
            <CheckCircle2 size={16} />
            <span>
              <strong>Verified Read:</strong> You confirmed that you have read, understood, and are acquainted with this policy.
            </span>
          </p>
        )}
        {mustConfirm && !isAck && (
          <div className="policy-verify-box">
            <div className="policy-verify-head">
              <ShieldCheck size={15} className="txt-amber" />
              <strong>Policy Reading Verification</strong>
            </div>
            <p className="policy-verify-note">
              Please review the policy details above carefully before verifying.
            </p>
            <label className="policy-confirm">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              <span>
                I guarantee and verify that I have read the <strong>{policy.title}</strong> policy in full, am acquainted with its rules, and agree to follow them.
              </span>
            </label>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn-outline" onClick={onClose}>
            Close
          </button>
          {mustConfirm && !isAck && (
            <button
              type="button"
              className="btn-primary"
              disabled={!confirmed || submitting}
              onClick={handleVerifyRead}
            >
              <CheckCircle2 size={14} /> {submitting ? 'Verifying...' : 'Verify & Confirm Read'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function PolicyEditorModal({ open, policy, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Conduct');
  const [iconKey, setIconKey] = useState('conduct');
  const [summary, setSummary] = useState('');
  const [pointsText, setPointsText] = useState('');
  const [pdfName, setPdfName] = useState('');
  const [isNew, setIsNew] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (policy) {
      setTitle(policy.title || '');
      setCategory(policy.category || 'Conduct');
      setIconKey(policy.iconKey || 'conduct');
      setSummary(policy.summary || '');
      setPointsText((policy.points || []).join('\n'));
      setPdfName(policy.pdfName || '');
      setIsNew(policy.isNew ?? true);
    } else {
      setTitle('');
      setCategory('Conduct');
      setIconKey('conduct');
      setSummary('');
      setPointsText('');
      setPdfName('');
      setIsNew(true);
    }
  }, [open, policy]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const points = pointsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    onSave(
      {
        title: title.trim(),
        category,
        iconKey,
        summary: summary.trim(),
        points: points.length ? points : [summary.trim()],
        pdfName: pdfName.trim(),
        isNew,
      },
      policy?.id || null
    );
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-box-md" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <ShieldCheck size={18} className="txt-blue" />
            <h3>{policy ? `Edit Policy — ${policy.title}` : 'Add New Company Policy'}</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Policy Title
            <input
              type="text"
              placeholder="e.g., No Smoking Policy"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>

          <div className="two-col-mini">
            <label>
              Category Badge
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Safety">Safety</option>
                <option value="Conduct">Conduct</option>
                <option value="Leave">Leave</option>
                <option value="IT">IT</option>
              </select>
            </label>
            <label>
              Policy Icon
              <select value={iconKey} onChange={(e) => setIconKey(e.target.value)}>
                <option value="safety">No Smoking / Safety</option>
                <option value="dress">Dress Code</option>
                <option value="leave">Attendance & Leave</option>
                <option value="conduct">Code of Conduct</option>
                <option value="harassment">Anti Harassment</option>
                <option value="it">IT & Data Security</option>
                <option value="wfh">Work From Home</option>
              </select>
            </label>
          </div>

          <label>
            One-Line Summary
            <input
              type="text"
              placeholder="Short 1-line summary shown on the policy card..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
          </label>

          <label>
            Key Guidelines (one per line)
            <textarea
              rows="3"
              placeholder="Enter key rules and clauses, each on a new line..."
              value={pointsText}
              onChange={(e) => setPointsText(e.target.value)}
            />
          </label>

          <div className="policy-pdf-upload-box">
            <div>
              <strong>Attach Policy PDF</strong>
              <span>{pdfName || 'No PDF uploaded yet'}</span>
            </div>
            <div className="pf-doc-actions">
              <label className="btn-outline btn-sm pf-pdf-upload-lbl">
                <Upload size={13} /> {pdfName ? 'Replace PDF' : 'Upload PDF'}
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setPdfName(f.name);
                  }}
                />
              </label>
              {pdfName && (
                <button type="button" className="btn-outline btn-xs" onClick={() => setPdfName('')}>
                  Remove
                </button>
              )}
            </div>
          </div>

          <label className="pf-inline-check">
            <input type="checkbox" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} />
            <span>Highlight with &quot;New&quot; tag across employee dashboards</span>
          </label>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {policy ? 'Save Policy Updates' : 'Publish Policy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PolicyAckModal({ policy, employees = [], onClose, onRemind }) {
  if (!policy) return null;
  const ackSet = new Set(policy.acknowledgedBy || []);
  const ackList = employees.filter((e) => ackSet.has(e.id));
  const pendingList = employees.filter((e) => !ackSet.has(e.id));
  const pct = employees.length ? Math.round((ackList.length / employees.length) * 100) : 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-box-md" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <Users size={18} className="txt-blue" />
            <h3>Acknowledgements — {policy.title}</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="ack-progress-head">
          <span>
            <strong>{ackList.length}</strong> of <strong>{employees.length}</strong> employees acknowledged ({pct}%)
          </span>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="ack-modal-columns">
          <div className="ack-col">
            <h4 className="ack-col-title ack-green">
              <CheckCircle2 size={14} /> Acknowledged ({ackList.length})
            </h4>
            {ackList.length === 0 ? (
              <p className="muted">No employees acknowledged yet.</p>
            ) : (
              <ul className="ack-emp-list">
                {ackList.map((e) => (
                  <li key={e.id}>
                    <div>
                      <strong>{e.name}</strong>
                      <span>{e.id} · {e.department}</span>
                    </div>
                    <span className="pill-green">Read ✓</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="ack-col">
            <h4 className="ack-col-title ack-amber">
              <Clock size={14} /> Pending ({pendingList.length})
            </h4>
            {pendingList.length === 0 ? (
              <p className="muted">100% of employees have acknowledged!</p>
            ) : (
              <ul className="ack-emp-list">
                {pendingList.map((e) => (
                  <li key={e.id}>
                    <div>
                      <strong>{e.name}</strong>
                      <span>{e.id} · {e.department}</span>
                    </div>
                    <button
                      type="button"
                      className="btn-outline btn-xs"
                      onClick={() => onRemind?.(e, policy)}
                    >
                      Remind
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
