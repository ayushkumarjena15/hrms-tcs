import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  Mail,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { isAdminRole } from '../../data/roles';

export default function OnboardingPage({
  personaKey = 'employee',
  personaName = '',
  onboardingRecords = [],
  onCreateOnboarding,
  onUpdateOnboarding,
  onDeleteOnboarding,
}) {
  const isAdmin = isAdminRole(personaKey);
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectedId, setSelectedId] = useState(onboardingRecords[0]?.id || '');

  const [newCandidate, setNewCandidate] = useState({
    employeeName: '',
    email: '',
    designation: '',
    department: 'Engineering',
    city: 'Gurugram',
    joiningDate: '',
    mailDraftSent: true,
  });

  const activeRecord =
    onboardingRecords.find((r) => r.id === selectedId) || onboardingRecords[0];

  const [signatureInput, setSignatureInput] = useState(activeRecord?.employeeName || personaName);
  const [uanInput, setUanInput] = useState(activeRecord?.uanNumber || '');
  const [pfInput, setPfInput] = useState(activeRecord?.pfNumber || '');
  const [mailSubjectDraft, setMailSubjectDraft] = useState(activeRecord?.mailSubject || '');
  const [mailBodyDraft, setMailBodyDraft] = useState(activeRecord?.mailBody || '');

  const selectCandidate = (rec) => {
    setSelectedId(rec.id);
    setSignatureInput(rec.employeeName);
    setUanInput(rec.uanNumber || '');
    setPfInput(rec.pfNumber || '');
    setMailSubjectDraft(rec.mailSubject || '');
    setMailBodyDraft(rec.mailBody || '');
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newCandidate.employeeName.trim() || !newCandidate.email.trim()) return;
    onCreateOnboarding?.(newCandidate);
    setNewCandidate({
      employeeName: '',
      email: '',
      designation: '',
      department: 'Engineering',
      city: 'Gurugram',
      joiningDate: '',
      mailDraftSent: true,
    });
    setShowNewForm(false);
  };

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Onboarding Automation, Mail Triggers &amp; Statutory Compliance</h2>
          <p>
            Automated upload-document email drafts, Digital Signature / Acceptance, Policy Declaration, and Nomination, Insurance, UAN &amp; PF setup.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowNewForm((v) => !v)}
          >
            <Plus size={15} /> Add New Joiner Onboarding
          </button>
        )}
      </div>

      {showNewForm && isAdmin && (
        <form className="hrms-card inline-admin-form" onSubmit={handleCreate}>
          <div className="card-head">
            <h3>Initialize Candidate Onboarding &amp; Trigger Welcome Mail Draft</h3>
          </div>
          <div className="form-3col">
            <label>
              Candidate Full Name
              <input
                type="text"
                placeholder="e.g., Priya Nair"
                value={newCandidate.employeeName}
                onChange={(e) => setNewCandidate({ ...newCandidate, employeeName: e.target.value })}
                required
              />
            </label>
            <label>
              Corporate / Candidate Email
              <input
                type="email"
                placeholder="priya.nair@company.com"
                value={newCandidate.email}
                onChange={(e) => setNewCandidate({ ...newCandidate, email: e.target.value })}
                required
              />
            </label>
            <label>
              Designation
              <input
                type="text"
                required
                placeholder="e.g., Software Engineer"
                value={newCandidate.designation}
                onChange={(e) => setNewCandidate({ ...newCandidate, designation: e.target.value })}
              />
            </label>
            <label>
              Department
              <select
                value={newCandidate.department}
                onChange={(e) => setNewCandidate({ ...newCandidate, department: e.target.value })}
              >
                <option>Engineering</option>
                <option>Design &amp; Product</option>
                <option>Quality Assurance</option>
                <option>Operations</option>
                <option>HR &amp; Ops</option>
              </select>
            </label>
            <label>
              Location / City
              <select
                value={newCandidate.city}
                onChange={(e) => setNewCandidate({ ...newCandidate, city: e.target.value })}
              >
                <option>Gurugram</option>
                <option>Bengaluru</option>
                <option>Mumbai</option>
              </select>
            </label>
            <label>
              Joining Date
              <input
                type="date"
                required
                value={newCandidate.joiningDate}
                onChange={(e) => setNewCandidate({ ...newCandidate, joiningDate: e.target.value })}
              />
            </label>
          </div>
          <div className="inline-form-actions">
            <button type="button" className="btn-outline btn-xs" onClick={() => setShowNewForm(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary btn-xs-pad">
              Create &amp; Trigger Document Upload Mail
            </button>
          </div>
        </form>
      )}

      <div className="onboarding-layout">
        {/* Candidate List */}
        <div className="hrms-card">
          <div className="card-head">
            <h3>Active Onboarding Queue ({onboardingRecords.length})</h3>
          </div>
          <div className="onboarding-list">
            {onboardingRecords.length === 0 && <div className="admin-empty-box">Nobody is joining at the moment.</div>}
            {onboardingRecords.map((rec) => (
              <div
                key={rec.id}
                className={`onboarding-list-item ${activeRecord?.id === rec.id ? 'active' : ''}`}
                onClick={() => selectCandidate(rec)}
              >
                <div>
                  <strong>{rec.employeeName}</strong>
                  <span>{rec.designation} · {rec.city} · DOJ {rec.joiningDate}</span>
                </div>
                <div className="action-btn-group">
                  <span className={rec.status === 'Completed' ? 'pill-green' : 'pill-amber'}>
                    {rec.status}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn-outline btn-xs btn-danger-ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteOnboarding?.(rec.id);
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Detailed Workflow Workspace */}
        {activeRecord && (
          <div className="hrms-card onboarding-detail-card">
            <div className="card-head">
              <div>
                <h3>{activeRecord.employeeName} ({activeRecord.id})</h3>
                <span className="muted-xs">{activeRecord.email} · {activeRecord.department}</span>
              </div>
              <span className={activeRecord.status === 'Completed' ? 'pill-green' : 'pill-blue-soft'}>
                {activeRecord.status}
              </span>
            </div>

            {/* 1. Trigger Email Draft to Upload All Documents */}
            <div className="onb-section">
              <div className="onb-section-head">
                <strong><Mail size={15} className="txt-blue" /> 1. Document Upload Welcome Mail Draft</strong>
                <span className={activeRecord.mailDraftSent ? 'pill-green-soft' : 'pill-amber'}>
                  {activeRecord.mailDraftSent ? 'Mail Draft Triggered' : 'Draft Pending'}
                </span>
              </div>
              <div className="onb-mail-box" data-unsaved="Document Upload Welcome Mail">
                <input
                  type="text"
                  value={mailSubjectDraft || activeRecord.mailSubject}
                  onChange={(e) => setMailSubjectDraft(e.target.value)}
                  placeholder="Email Subject"
                />
                <textarea
                  rows={3}
                  value={mailBodyDraft || activeRecord.mailBody}
                  onChange={(e) => setMailBodyDraft(e.target.value)}
                />
                <div className="inline-form-actions">
                  <button
                    type="button"
                    className="btn-primary btn-xs-pad"
                    data-save
                    onClick={() =>
                      onUpdateOnboarding?.(activeRecord.id, {
                        mailDraftSent: true,
                        mailSubject: mailSubjectDraft || activeRecord.mailSubject,
                        mailBody: mailBodyDraft || activeRecord.mailBody,
                      })
                    }
                  >
                    <Send size={13} /> {activeRecord.mailDraftSent ? 'Re-Trigger Document Request Email' : 'Trigger Upload Mail Draft'}
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Documents, Digital Sign / Accept, Declaration */}
            <div className="onb-section">
              <div className="onb-section-head">
                <strong><FileSignature size={15} className="txt-blue" /> 2. Documents, Digital Signature &amp; Acknowledgement Declaration</strong>
              </div>
              <div className="onb-checks-grid">
                <button
                  type="button"
                  className={`onb-step-pill ${activeRecord.documentsUploaded ? 'done' : ''}`}
                  onClick={() =>
                    onUpdateOnboarding?.(activeRecord.id, { documentsUploaded: !activeRecord.documentsUploaded })
                  }
                >
                  <UploadCloud size={15} />
                  <span>
                    {activeRecord.documentsUploaded
                      ? 'KYC & Education Docs Uploaded ✓'
                      : 'Mark All Required Docs Uploaded'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`onb-step-pill ${activeRecord.declarationAccepted ? 'done' : ''}`}
                  onClick={() =>
                    onUpdateOnboarding?.(activeRecord.id, { declarationAccepted: !activeRecord.declarationAccepted })
                  }
                >
                  <ClipboardCheck size={15} />
                  <span>
                    {activeRecord.declarationAccepted
                      ? 'Declaration & Policies Acknowledged ✓'
                      : 'Accept Declaration of Acknowledgement'}
                  </span>
                </button>
              </div>

              <div className="onb-sign-row">
                <input
                  type="text"
                  placeholder="Type full legal name for Digital Signature"
                  value={signatureInput}
                  onChange={(e) => setSignatureInput(e.target.value)}
                />
                <button
                  type="button"
                  className={activeRecord.digitalSigned ? 'btn-outline btn-xs-pad' : 'btn-primary btn-xs-pad'}
                  onClick={() =>
                    onUpdateOnboarding?.(activeRecord.id, { digitalSigned: !activeRecord.digitalSigned })
                  }
                >
                  <CheckCircle2 size={14} />{' '}
                  {activeRecord.digitalSigned ? 'Digitally Signed & Accepted ✓' : 'Digital Sign & Accept'}
                </button>
              </div>
            </div>

            {/* 3. Statutory Nomination, Group Insurance, UAN & PF */}
            <div className="onb-section">
              <div className="onb-section-head">
                <strong><ShieldCheck size={15} className="txt-green" /> 3. Statutory Onboarding: Nomination, Insurance, UAN &amp; PF</strong>
              </div>
              <div className="form-2col">
                <label>
                  PF / Gratuity Nomination Form
                  <select
                    value={activeRecord.nominationStatus}
                    onChange={(e) => onUpdateOnboarding?.(activeRecord.id, { nominationStatus: e.target.value })}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Submitted">Submitted (Form 2 Verified)</option>
                  </select>
                </label>
                <label>
                  Group Medical Insurance Enrollment
                  <select
                    value={activeRecord.insuranceStatus}
                    onChange={(e) => onUpdateOnboarding?.(activeRecord.id, { insuranceStatus: e.target.value })}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Enrolled">Enrolled (Family Floater ₹5L)</option>
                  </select>
                </label>
                <label>
                  EPFO UAN Number
                  <input
                    type="text"
                    placeholder="12-digit UAN"
                    value={uanInput}
                    onChange={(e) => setUanInput(e.target.value)}
                  />
                </label>
                <label>
                  PF Account Number
                  <input
                    type="text"
                    placeholder="e.g. GNGGN3622193..."
                    value={pfInput}
                    onChange={(e) => setPfInput(e.target.value)}
                  />
                </label>
              </div>
              <div className="inline-form-actions">
                <button
                  type="button"
                  className="btn-primary btn-xs-pad"
                  onClick={() =>
                    onUpdateOnboarding?.(activeRecord.id, {
                      uanNumber: uanInput,
                      pfNumber: pfInput,
                    })
                  }
                >
                  Save UAN, PF &amp; Statutory Details
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
