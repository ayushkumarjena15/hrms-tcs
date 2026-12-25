import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Save,
  ShieldCheck,
  BookUser,
  GraduationCap,
  Camera,
  Eye,
  EyeOff,
  Plus,
  Pencil,
  Trash2,
  FileText,
  Search,
  BookOpenCheck,
  Upload,
  X,
} from 'lucide-react';
import BirthDatePicker from '../../components/common/BirthDatePicker';
import { EmployeeAvatar } from '../../components/layout/BrandAssets';
import { PICTURE_TYPES, readProfilePhoto } from '../../utils/pictures';
import { EMPLOYEE_DOCUMENTS } from '../../data/mockHrmsData';
import {
  formatDocumentSize,
  formatUploadDateLabel,
  getContactDetails,
  getGeneralDetails,
  getPersonalDocuments,
  inferDocumentFileType,
} from '../../utils/profileDetails';
import { noteSaving } from '../../utils/unsavedChanges';
import ContactVerification from './ContactVerification';
import ProfileProgress from './ProfileProgress';

const OFFICIAL_TYPE_OPTIONS = [
  'All Types',
  'Onboarding',
  'Career',
  'Payroll',
  'Tax',
  'Transfer Letter',
];

const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const GRADUATION_OPTIONS = ['UG', 'PG', 'HSC / 12th', 'SSC / 10th', 'Diploma'];

function formatMaskedAadhaar(digits = '') {
  const clean = digits.replace(/\s+/g, '');
  if (clean.length <= 4) return clean || '—';
  return `XXXXXXXX${clean.slice(-4)}`;
}

function resolvePersonalTab(activeSub) {
  if (activeSub === 'personal-bank') return 'bank';
  if (activeSub === 'personal-family') return 'family';
  if (activeSub === 'personal-documents') return 'documents';
  return 'profile';
}

export function DocumentsSectionPanel({
  documents,
  onOpenDoc,
  onShowToast,
  onSaveDocs,
  onSaveDocuments,
}) {
  const fileInputRef = useRef(null);
  const [docTab, setDocTab] = useState('personal');
  const [personalDocs, setPersonalDocs] = useState(documents || []);
  const [pendingUpload, setPendingUpload] = useState(null);
  const [officialTypeDraft, setOfficialTypeDraft] = useState('All Types');
  const [appliedOfficialType, setAppliedOfficialType] = useState('All Types');

  useEffect(() => {
    if (Array.isArray(documents)) {
      setPersonalDocs(documents);
    }
  }, [documents]);

  const filteredOfficial =
    appliedOfficialType === 'All Types'
      ? EMPLOYEE_DOCUMENTS
      : EMPLOYEE_DOCUMENTS.filter((d) => d.category === appliedOfficialType);

  const openSystemFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFilePicked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const fileType = inferDocumentFileType(file.name, file.type);
    const size = formatDocumentSize(file.size);
    const draft = {
      title: '',
      category: 'KYC',
      fileType,
      fileName: file.name,
      size,
      dataUrl: '',
    };
    setPendingUpload(draft);

    // Embed compact image/PDF previews cleanly under the API JSON size limit
    const canEmbed = file.size <= 400 * 1024 && /^(image\/|application\/pdf$)/i.test(file.type || '');
    if (canEmbed && typeof FileReader !== 'undefined') {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPendingUpload((prev) =>
            prev && prev.fileName === file.name && prev.size === size
              ? { ...prev, dataUrl: reader.result }
              : prev
          );
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!pendingUpload || !pendingUpload.title.trim()) return;
    const colorMap = { PDF: '#2563eb', IMG: '#ef4444', ZIP: '#eab308', DOC: '#0f766e', FILE: '#475569' };
    const created = {
      id: `pdoc-${Date.now()}`,
      date: formatUploadDateLabel(),
      title: pendingUpload.title.trim(),
      fileName: pendingUpload.fileName,
      fileType: pendingUpload.fileType,
      category: pendingUpload.category,
      size: pendingUpload.size,
      type: pendingUpload.fileType,
      ...(pendingUpload.dataUrl ? { dataUrl: pendingUpload.dataUrl } : {}),
      color: colorMap[pendingUpload.fileType] || '#2563eb',
    };
    const nextDocs = [created, ...personalDocs];
    setPersonalDocs(nextDocs);
    await onSaveDocuments?.(nextDocs);
    setPendingUpload(null);
    onShowToast(`Uploaded "${created.title}" to Personal Documents`);
  };

  const handleDeletePersonalDoc = async (docId) => {
    const nextDocs = personalDocs.filter((d) => d.id !== docId);
    setPersonalDocs(nextDocs);
    await onSaveDocuments?.(nextDocs);
    onShowToast('Removed document from Personal Documents', 'info');
  };

  return (
    <div className="hrms-card pf-panel-card">
      <div className="pf-doc-header">
        <div>
          <h3>Employee Documents</h3>
        </div>
        <button
          type="button"
          className="btn-primary btn-sm-pad"
          onClick={() => (onSaveDocs ? onSaveDocs() : onShowToast('Document preferences saved'))}
        >
          <Save size={14} /> Save
        </button>
      </div>

      <div className="pf-subtabs-bar">
        <div className="pf-subtabs">
          <button
            type="button"
            className={`pf-subtab-btn ${docTab === 'personal' ? 'active' : ''}`}
            onClick={() => setDocTab('personal')}
          >
            <FileText size={14} />
            <span>Personal Documents</span>
          </button>
          <button
            type="button"
            className={`pf-subtab-btn ${docTab === 'official' ? 'active' : ''}`}
            onClick={() => setDocTab('official')}
          >
            <BookOpenCheck size={14} />
            <span>Official Documents</span>
          </button>
        </div>
        <button
          type="button"
          className="pf-statutory-link"
          onClick={() => onShowToast('Downloading statutory PF / Form-11 / Nomination bundle (PDF)...')}
        >
          Click here <span>to download the statutory forms</span>
        </button>
      </div>

      {docTab === 'personal' && (
        <div className="pf-doc-body">
          <div className="pf-doc-upload-bar">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.zip,.doc,.docx,.xls,.xlsx"
              hidden
              onChange={handleFilePicked}
            />
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={openSystemFilePicker}
            >
              <Upload size={13} /> Upload Document
            </button>
          </div>

          {personalDocs.length === 0 ? (
            <div className="pf-empty-state">No personal documents uploaded yet. Click &quot;Upload Document&quot; to choose a file and give it a title.</div>
          ) : (
            <div className="pf-personal-doc-list">
              {personalDocs.map((doc) => (
              <div key={doc.id} className="pf-personal-doc-item">
                <div className="pf-doc-date-lbl">{doc.date}</div>
                <div className="pf-doc-row">
                  <div className={`pf-file-badge ${(doc.fileType || 'pdf').toLowerCase()}`}>
                    {doc.fileType || 'PDF'}
                  </div>
                  <div className="pf-doc-info">
                    <div className="pf-doc-title">{doc.title}</div>
                    {doc.fileName && <span className="pf-doc-filename">{doc.fileName} · {doc.size || 'File'}</span>}
                    <span className={`pf-doc-cat-pill ${(doc.category || 'others').toLowerCase()}`}>
                      {doc.category}
                    </span>
                  </div>
                  <div className="pf-doc-actions">
                    <span className="pill-slate" title="Downloads enabled only in Mobile App">Mobile App Download</span>
                    <button
                      type="button"
                      className="btn-outline btn-sm"
                      onClick={() => onOpenDoc?.(doc)}
                    >
                      View Only
                    </button>
                    <button
                      type="button"
                      className="btn-outline btn-xs btn-danger-ghost"
                      title="Remove document"
                      aria-label={`Remove ${doc.title}`}
                      onClick={() => handleDeletePersonalDoc(doc.id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
              ))}
            </div>
          )}

          {pendingUpload && (
            <div className="modal-backdrop" onClick={() => setPendingUpload(null)}>
              <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                <div className="modal-head">
                  <div className="modal-title-wrap">
                    <FileText size={18} className="txt-blue" />
                    <h3>Give Document a Title</h3>
                  </div>
                  <button type="button" className="icon-btn-sm" onClick={() => setPendingUpload(null)}>
                    <X size={16} />
                  </button>
                </div>
                <form onSubmit={handleUploadSubmit} className="modal-form" data-changed>
                  <div className="pf-upload-file-chip">
                    <span className={`pf-file-badge ${pendingUpload.fileType.toLowerCase()}`}>
                      {pendingUpload.fileType}
                    </span>
                    <div className="pf-upload-file-meta">
                      <strong>{pendingUpload.fileName}</strong>
                      <span>{pendingUpload.size} · Selected from your device</span>
                    </div>
                    <button
                      type="button"
                      className="btn-outline btn-xs"
                      onClick={openSystemFilePicker}
                    >
                      Change File
                    </button>
                  </div>
                  <label>
                    Document Title
                    <input
                      autoFocus
                      type="text"
                      placeholder="e.g., Aadhaar Card, Degree Certificate, Passport"
                      value={pendingUpload.title}
                      onChange={(e) => setPendingUpload({ ...pendingUpload, title: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Category
                    <select
                      value={pendingUpload.category}
                      onChange={(e) => setPendingUpload({ ...pendingUpload, category: e.target.value })}
                    >
                      <option value="KYC">KYC</option>
                      <option value="Identity">Identity</option>
                      <option value="Education">Education</option>
                      <option value="Others">Others</option>
                    </select>
                  </label>
                  <div className="modal-actions">
                    <button type="button" className="btn-outline" onClick={() => setPendingUpload(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary">
                      <Upload size={14} /> Save Document
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {docTab === 'official' && (
        <div className="pf-doc-body">
          <div className="pf-official-filter">
            <label className="pf-official-select-wrap">
              <span>Type</span>
              <select
                value={officialTypeDraft}
                onChange={(e) => setOfficialTypeDraft(e.target.value)}
              >
                {OFFICIAL_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t === 'All Types' ? 'Type (All)' : t}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn-primary btn-sm-pad"
              onClick={() => setAppliedOfficialType(officialTypeDraft)}
            >
              <Search size={14} /> Search Now
            </button>
          </div>

          {filteredOfficial.length === 0 ? (
            <div className="pf-empty-state">No letter transactions found!</div>
          ) : (
            <div className="pf-personal-doc-list">
              {filteredOfficial.map((doc) => (
                <div key={doc.id} className="pf-personal-doc-item">
                  <div className="pf-doc-date-lbl">{doc.date.toUpperCase()}</div>
                  <div className="pf-doc-row">
                    <div className="pf-file-badge pdf">{doc.type}</div>
                    <div className="pf-doc-info">
                      <div className="pf-doc-title">{doc.title}</div>
                      <span className="pill-blue-soft">{doc.category}</span>
                    </div>
                    <div className="pf-doc-actions">
                      <span className="pill-slate" title="Downloads enabled only in Mobile App">Mobile App Download</span>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        onClick={() => onOpenDoc?.(doc)}
                      >
                        View Only
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProfileWorkspace({
  persona,
  verifiedContact,
  onSendContactCode,
  onVerifyContactCode,
  activeSub,
  onSaveProfile,
  onOpenDoc,
  onShowToast,
}) {
  const [sectionTab, setSectionTab] = useState(() => resolvePersonalTab(activeSub));
  const [profileSubTab, setProfileSubTab] = useState('general');
  const [showAadhaar, setShowAadhaar] = useState(false);

  const [generalForm, setGeneralForm] = useState(() => getGeneralDetails(persona));
  const [commForm, setCommForm] = useState(() => getContactDetails(persona));

  const [educationList, setEducationList] = useState(persona.education || []);
  const [eduFormOpen, setEduFormOpen] = useState(false);
  const [eduEditingId, setEduEditingId] = useState(null);
  const [eduDraft, setEduDraft] = useState({
    graduationType: 'UG',
    degree: '',
    year: '',
    score: '',
  });

  const [bankList, setBankList] = useState(persona.bankAccounts || []);
  const [bankFormOpen, setBankFormOpen] = useState(false);
  const [bankEditingId, setBankEditingId] = useState(null);
  const [bankDraft, setBankDraft] = useState({
    bankName: '',
    accountNo: '',
    ifsc: '',
    branch: '',
    isDefault: false,
  });

  const [familyList, setFamilyList] = useState(persona.family || []);
  const [familyFormOpen, setFamilyFormOpen] = useState(false);
  const [familyDraft, setFamilyDraft] = useState({
    name: '',
    relation: 'Spouse',
    dob: '',
    contact: '',
    nominee: false,
  });

  useEffect(() => {
    setSectionTab(resolvePersonalTab(activeSub));
  }, [activeSub]);

  // The photo is saved on its own. It must not reset the form and lose what the person is typing.
  const savedDetails = useMemo(() => JSON.stringify({ ...persona, photo: undefined }), [persona]);

  useEffect(() => {
    setGeneralForm(getGeneralDetails(persona));
    setCommForm(getContactDetails(persona));
    setEducationList(persona.education || []);
    setBankList(persona.bankAccounts || []);
    setFamilyList(persona.family || []);
  }, [savedDetails]);

  const profileCardRef = useRef(null);
  const photoInputRef = useRef(null);
  const handlePhotoPicked = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      await onSaveProfile({ photo: await readProfilePhoto(file) });
    } catch (err) {
      onShowToast(err.message, 'info');
    }
  };

  const openSection = (id) => {
    const isProfileTab = ['general', 'communication', 'education'].includes(id);
    setSectionTab(isProfileTab ? 'profile' : id);
    if (isProfileTab) setProfileSubTab(id);
  };

  const handleSaveProfileSection = () => {
    const formattedPhone = generalForm.mobileDigits.startsWith('+')
      ? generalForm.mobileDigits
      : `+91 ${generalForm.mobileDigits}`;
    const present = commForm.presentAddress;
    const combinedAddress = [present.line1, present.city, present.state, present.pincode]
      .filter(Boolean)
      .join(', ');

    onSaveProfile({
      name: generalForm.name,
      mobileDigits: generalForm.mobileDigits,
      phone: formattedPhone,
      gender: generalForm.gender,
      personalEmail: generalForm.personalEmail,
      email: generalForm.email,
      dobDisplay: generalForm.dobDisplay,
      fatherName: generalForm.fatherName,
      bloodGroup: generalForm.bloodGroup,
      aadhaarNumber: generalForm.aadhaarNumber,
      esicNumber: generalForm.esicNumber,
      pfNumber: generalForm.pfNumber,
      differentlyAbled: generalForm.differentlyAbled,
      emergencyPhone: commForm.emergencyPhone,
      emergencyNumber: commForm.emergencyPhone && `+91 ${commForm.emergencyPhone}`,
      emergencyContactName: commForm.emergencyContactName,
      presentAddress: commForm.presentAddress,
      permanentAddress: commForm.sameAsPresent ? commForm.presentAddress : commForm.permanentAddress,
      address: combinedAddress || persona.address,
      education: educationList,
      bank: {
        ...persona.bank,
        pan: generalForm.pan,
        uan: generalForm.uan,
      },
    });
    onShowToast('Profile details saved successfully');
  };

  const handleSameAsPresentToggle = (checked) => {
    setCommForm((prev) => ({
      ...prev,
      sameAsPresent: checked,
      permanentAddress: checked ? { ...prev.presentAddress } : prev.permanentAddress,
    }));
  };

  const handlePresentAddrChange = (field, val) => {
    setCommForm((prev) => {
      const nextPresent = { ...prev.presentAddress, [field]: val };
      return {
        ...prev,
        presentAddress: nextPresent,
        permanentAddress: prev.sameAsPresent ? nextPresent : prev.permanentAddress,
      };
    });
  };

  const handleSaveEducation = (e) => {
    e.preventDefault();
    if (!eduDraft.degree.trim() || !eduDraft.year.trim()) return;
    let next;
    if (eduEditingId) {
      next = educationList.map((item) =>
        item.id === eduEditingId ? { ...item, ...eduDraft } : item
      );
      onShowToast('Education record updated');
    } else {
      next = [...educationList, { id: `edu-${Date.now()}`, ...eduDraft }];
      onShowToast('Education record added');
    }
    setEducationList(next);
    onSaveProfile({ education: next });
    setEduFormOpen(false);
    setEduEditingId(null);
    setEduDraft({ graduationType: 'UG', degree: '', year: '', score: '' });
  };

  const handleSaveBank = (e) => {
    e.preventDefault();
    if (!bankDraft.bankName.trim() || !bankDraft.accountNo.trim() || !bankDraft.ifsc.trim()) return;
    let next = bankList;
    if (bankDraft.isDefault) {
      next = next.map((b) => ({ ...b, isDefault: false }));
    }
    if (bankEditingId) {
      next = next.map((b) => (b.id === bankEditingId ? { ...b, ...bankDraft } : b));
    } else {
      next = [
        ...next,
        {
          id: `bank-${Date.now()}`,
          ...bankDraft,
          status: 'Approved',
        },
      ];
    }
    setBankList(next);
    const defAcc = next.find((b) => b.isDefault) || next[0];
    onSaveProfile({
      bankAccounts: next,
      bank: defAcc
        ? {
            ...persona.bank,
            bankName: defAcc.bankName,
            accountNumber: `XXXX XXXX ${defAcc.accountNo.slice(-4)}`,
            ifsc: defAcc.ifsc,
            branch: defAcc.branch || persona.bank.branch,
          }
        : persona.bank,
    });
    setBankFormOpen(false);
    setBankEditingId(null);
    setBankDraft({ bankName: '', accountNo: '', ifsc: '', branch: '', isDefault: false });
    onShowToast('Bank account details updated');
  };

  const handleSaveFamily = (e) => {
    e.preventDefault();
    if (!familyDraft.name.trim()) return;
    const next = [...familyList, familyDraft];
    setFamilyList(next);
    onSaveProfile({ family: next });
    setFamilyFormOpen(false);
    setFamilyDraft({ name: '', relation: 'Spouse', dob: '', contact: '', nominee: false });
    onShowToast(`Added ${familyDraft.name} to Family Details`);
  };

  return (
    <div className="module-page">
      {/* Top 4-Section Switcher: Profile | Bank Details | Family Details | Documents */}
      <div className="module-header">
        <div>
          <h2>Personal Information</h2>
          <p>Manage your employee profile, bank details, family nominations, and documents.</p>
        </div>
        <div className="tab-pills">
          <button
            type="button"
            className={sectionTab === 'profile' ? 'active' : ''}
            onClick={() => setSectionTab('profile')}
          >
            Profile
          </button>
          <button
            type="button"
            className={sectionTab === 'bank' ? 'active' : ''}
            onClick={() => setSectionTab('bank')}
          >
            Bank Details
          </button>
          <button
            type="button"
            className={sectionTab === 'family' ? 'active' : ''}
            onClick={() => setSectionTab('family')}
          >
            Family Details
          </button>
          <button
            type="button"
            className={sectionTab === 'documents' ? 'active' : ''}
            onClick={() => setSectionTab('documents')}
          >
            Documents
          </button>
        </div>
      </div>

      <ProfileProgress person={persona} verifiedContact={verifiedContact} onOpenSection={openSection} />

      {/* SECTION 1: MY PROFILE (General | Communication | Education Details) */}
      {sectionTab === 'profile' && (
        <div className="hrms-card pf-panel-card" data-unsaved="My Profile" ref={profileCardRef}>
          <div className="pf-top-header">
            <div>
              <h3 className="pf-page-title">My Profile</h3>
              <p className="pf-meta-line">
                Name : {generalForm.name || persona.name} ~ Code : {persona.id} ~ DOJ :{' '}
                {persona.dojDisplay || persona.joiningDate}
              </p>
            </div>
            <button
              type="button"
              className="btn-primary btn-sm-pad"
              data-save
              onClick={handleSaveProfileSection}
            >
              <Save size={14} /> Save
            </button>
          </div>

          <div className="pf-subtabs">
            <button
              type="button"
              className={`pf-subtab-btn ${profileSubTab === 'general' ? 'active' : ''}`}
              onClick={() => setProfileSubTab('general')}
            >
              <ShieldCheck size={14} />
              <span>General</span>
            </button>
            <button
              type="button"
              className={`pf-subtab-btn ${profileSubTab === 'communication' ? 'active' : ''}`}
              onClick={() => setProfileSubTab('communication')}
            >
              <BookUser size={14} />
              <span>Communication</span>
            </button>
            <button
              type="button"
              className={`pf-subtab-btn ${profileSubTab === 'education' ? 'active' : ''}`}
              onClick={() => setProfileSubTab('education')}
            >
              <GraduationCap size={14} />
              <span>Education Details</span>
            </button>
          </div>

          {/* Sub-tab 1.1: General */}
          {profileSubTab === 'general' && (
            <div className="pf-general-layout">
              <div className="pf-form-grid">
                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>
                      Name <span className="req">*</span>{' '}
                      <small className="hint">(as per Aadhaar Card)</small>
                    </label>
                    <span className="char-count">{generalForm.name.length}/100</span>
                  </div>
                  <input
                    type="text"
                    maxLength={100}
                    value={generalForm.name}
                    onChange={(e) => setGeneralForm({ ...generalForm, name: e.target.value })}
                  />
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>
                      Gender <span className="req">*</span>
                    </label>
                  </div>
                  <select
                    value={generalForm.gender}
                    onChange={(e) => setGeneralForm({ ...generalForm, gender: e.target.value })}
                  >
                    <option value="">-- select an option --</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>
                      Mobile No. <span className="req">*</span>
                    </label>
                  </div>
                  <div className="pf-phone-input">
                    <span className="pf-phone-prefix">+ 91</span>
                    <input
                      type="tel"
                      placeholder="10-digit mobile number"
                      value={generalForm.mobileDigits}
                      onChange={(e) =>
                        setGeneralForm({ ...generalForm, mobileDigits: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>
                      Personal Email <span className="req">*</span>
                    </label>
                  </div>
                  <input
                    type="email"
                    value={generalForm.personalEmail}
                    onChange={(e) =>
                      setGeneralForm({ ...generalForm, personalEmail: e.target.value })
                    }
                  />
                </div>

                <ContactVerification
                  mobile={generalForm.mobileDigits}
                  email={generalForm.personalEmail}
                  verifiedContact={verifiedContact}
                  onSendCode={onSendContactCode}
                  onVerifyCode={onVerifyContactCode}
                  onVerified={() => {
                    noteSaving(profileCardRef.current);
                    return handleSaveProfileSection();
                  }}
                />

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>Official Email</label>
                  </div>
                  <input
                    type="email"
                    placeholder="example@domain.com"
                    value={generalForm.email}
                    onChange={(e) => setGeneralForm({ ...generalForm, email: e.target.value })}
                  />
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>
                      Date of Birth <span className="req">*</span>{' '}
                      <small className="hint">(DD-MM-YYYY as per Aadhaar)</small>
                    </label>
                  </div>
                  <BirthDatePicker
                    value={generalForm.dobDisplay}
                    onChange={(dobDisplay) => setGeneralForm({ ...generalForm, dobDisplay })}
                  />
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>
                      Father&apos;s Name <span className="req">*</span>{' '}
                      <small className="hint">(Please specify as per Aadhaar)</small>
                    </label>
                    <span className="char-count">{generalForm.fatherName.length}/100</span>
                  </div>
                  <input
                    type="text"
                    maxLength={100}
                    value={generalForm.fatherName}
                    onChange={(e) => setGeneralForm({ ...generalForm, fatherName: e.target.value })}
                  />
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>Blood Group</label>
                  </div>
                  <select
                    value={generalForm.bloodGroup}
                    onChange={(e) =>
                      setGeneralForm({ ...generalForm, bloodGroup: e.target.value })
                    }
                  >
                    <option value="">-- select an option --</option>
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>Aadhaar Number</label>
                  </div>
                  <div className="pf-secret-input">
                    <input
                      type="text"
                      value={
                        showAadhaar
                          ? generalForm.aadhaarNumber
                          : formatMaskedAadhaar(generalForm.aadhaarNumber)
                      }
                      onChange={(e) =>
                        showAadhaar &&
                        setGeneralForm({ ...generalForm, aadhaarNumber: e.target.value })
                      }
                      readOnly={!showAadhaar}
                    />
                    <button
                      type="button"
                      className="pf-eye-btn"
                      onClick={() => setShowAadhaar((v) => !v)}
                      aria-label={showAadhaar ? 'Hide Aadhaar Number' : 'Show Aadhaar Number'}
                      title={showAadhaar ? 'Hide Aadhaar Number' : 'Show Aadhaar Number'}
                    >
                      {showAadhaar ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>PAN</label>
                  </div>
                  <input
                    type="text"
                    value={generalForm.pan}
                    onChange={(e) =>
                      setGeneralForm({ ...generalForm, pan: e.target.value.toUpperCase() })
                    }
                  />
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>UAN</label>
                  </div>
                  <input
                    type="text"
                    value={generalForm.uan}
                    onChange={(e) => setGeneralForm({ ...generalForm, uan: e.target.value })}
                  />
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>ESIC Number</label>
                  </div>
                  <input
                    type="text"
                    value={generalForm.esicNumber}
                    onChange={(e) =>
                      setGeneralForm({ ...generalForm, esicNumber: e.target.value })
                    }
                  />
                </div>

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label>PF Number</label>
                  </div>
                  <input
                    type="text"
                    value={generalForm.pfNumber}
                    onChange={(e) => setGeneralForm({ ...generalForm, pfNumber: e.target.value })}
                  />
                </div>

                <div className="pf-field pf-switch-field">
                  <div className="pf-label-row">
                    <label>Is Differently abled</label>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={generalForm.differentlyAbled}
                    className={`pf-toggle-switch ${generalForm.differentlyAbled ? 'on' : ''}`}
                    onClick={() =>
                      setGeneralForm({
                        ...generalForm,
                        differentlyAbled: !generalForm.differentlyAbled,
                      })
                    }
                  >
                    <span className="pf-toggle-knob" />
                  </button>
                </div>
              </div>

              <div className="pf-avatar-col">
                <div className="pf-avatar-ring-wrap">
                  <button
                    type="button"
                    className="pf-avatar-circle"
                    onClick={() => photoInputRef.current?.click()}
                    aria-label="Change profile photo"
                    title="Change profile photo"
                  >
                    <EmployeeAvatar persona={persona} size={persona.photo ? 140 : 112} popOut />
                  </button>
                  <button
                    type="button"
                    className="pf-camera-btn"
                    onClick={() => photoInputRef.current?.click()}
                    aria-label="Upload photo"
                    title="Change profile photo"
                  >
                    <Camera size={14} />
                  </button>
                  <input ref={photoInputRef} type="file" accept={PICTURE_TYPES} onChange={handlePhotoPicked} hidden />
                </div>
                {persona.photo && (
                  <button type="button" className="card-link" onClick={() => onSaveProfile({ photo: null })}>
                    Remove photo
                  </button>
                )}
                <strong className="pf-side-name">{persona.name}</strong>
                <span className="pf-side-role">
                  {persona.designation} · {persona.department}
                </span>
              </div>
            </div>
          )}

          {/* Sub-tab 1.2: Communication */}
          {profileSubTab === 'communication' && (
            <div className="pf-comm-layout">
              <div className="pf-comm-top">
                <div className="pf-comm-emerg">
                  <div className="pf-field">
                    <div className="pf-label-row">
                      <label>Emergency Contact No.</label>
                    </div>
                    <div className="pf-phone-input">
                      <span className="pf-phone-prefix">+ 91 ▾</span>
                      <input
                        type="text"
                        value={commForm.emergencyPhone}
                        onChange={(e) =>
                          setCommForm({ ...commForm, emergencyPhone: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="pf-field">
                    <div className="pf-label-row">
                      <label>Emergency Contact Person Name</label>
                    </div>
                    <input
                      type="text"
                      value={commForm.emergencyContactName}
                      onChange={(e) =>
                        setCommForm({ ...commForm, emergencyContactName: e.target.value })
                      }
                    />
                  </div>
                </div>

                <label className="pf-same-checkbox">
                  <input
                    type="checkbox"
                    checked={commForm.sameAsPresent}
                    onChange={(e) => handleSameAsPresentToggle(e.target.checked)}
                  />
                  <span>Permanent Address is same as Present Address</span>
                </label>
              </div>

              <div className="pf-address-columns">
                {/* Left Column: Present Address */}
                <div className="pf-addr-col">
                  <div className="pf-field">
                    <div className="pf-label-row">
                      <label>Present Address Line 1 <span className="req">*</span></label>
                      <span className="char-count">
                        {(commForm.presentAddress.line1 || '').length}/50
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={50}
                      value={commForm.presentAddress.line1 || ''}
                      onChange={(e) => handlePresentAddrChange('line1', e.target.value)}
                    />
                  </div>
                  <div className="pf-field">
                    <div className="pf-label-row"><label>Present Address Line 2</label></div>
                    <input
                      type="text"
                      placeholder="Street/Area/Locality"
                      value={commForm.presentAddress.line2 || ''}
                      onChange={(e) => handlePresentAddrChange('line2', e.target.value)}
                    />
                  </div>
                  <div className="pf-field">
                    <div className="pf-label-row"><label>Present Address Line 3</label></div>
                    <input
                      type="text"
                      value={commForm.presentAddress.line3 || ''}
                      onChange={(e) => handlePresentAddrChange('line3', e.target.value)}
                    />
                  </div>
                  <div className="pf-two-mini">
                    <div className="pf-field">
                      <div className="pf-label-row"><label>Country Name <span className="req">*</span></label></div>
                      <select
                        value={commForm.presentAddress.country || 'India'}
                        onChange={(e) => handlePresentAddrChange('country', e.target.value)}
                      >
                        <option value="India">India</option>
                        <option value="United States">United States</option>
                        <option value="United Kingdom">United Kingdom</option>
                      </select>
                    </div>
                    <div className="pf-field">
                      <div className="pf-label-row"><label>State Name <span className="req">*</span></label></div>
                      <select
                        value={commForm.presentAddress.state || ''}
                        onChange={(e) => handlePresentAddrChange('state', e.target.value)}
                      >
                        <option value="">-- select --</option>
                        {INDIAN_STATES.map((state) => (
                          <option key={state} value={state}>{state}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="pf-two-mini">
                    <div className="pf-field">
                      <div className="pf-label-row"><label>City <span className="req">*</span></label></div>
                      <input
                        type="text"
                        value={commForm.presentAddress.city || ''}
                        onChange={(e) => handlePresentAddrChange('city', e.target.value)}
                      />
                    </div>
                    <div className="pf-field">
                      <div className="pf-label-row">
                        <label>Pincode <span className="req">*</span></label>
                        <span className="char-count">
                          {(commForm.presentAddress.pincode || '').length}/6
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={6}
                        value={commForm.presentAddress.pincode || ''}
                        onChange={(e) => handlePresentAddrChange('pincode', e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Right Column: Permanent Address */}
                <div className="pf-addr-col">
                  <div className="pf-field">
                    <div className="pf-label-row">
                      <label>Permanent Address Line 1 <span className="req">*</span></label>
                      <span className="char-count">
                        {(commForm.permanentAddress.line1 || '').length}/50
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={50}
                      disabled={commForm.sameAsPresent}
                      value={commForm.permanentAddress.line1 || ''}
                      onChange={(e) =>
                        setCommForm({
                          ...commForm,
                          permanentAddress: { ...commForm.permanentAddress, line1: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="pf-field">
                    <div className="pf-label-row"><label>Permanent Address Line 2</label></div>
                    <input
                      type="text"
                      disabled={commForm.sameAsPresent}
                      value={commForm.permanentAddress.line2 || ''}
                      onChange={(e) =>
                        setCommForm({
                          ...commForm,
                          permanentAddress: { ...commForm.permanentAddress, line2: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="pf-field">
                    <div className="pf-label-row"><label>Permanent Address Line 3</label></div>
                    <input
                      type="text"
                      disabled={commForm.sameAsPresent}
                      value={commForm.permanentAddress.line3 || ''}
                      onChange={(e) =>
                        setCommForm({
                          ...commForm,
                          permanentAddress: { ...commForm.permanentAddress, line3: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="pf-two-mini">
                    <div className="pf-field">
                      <div className="pf-label-row"><label>Country Name <span className="req">*</span></label></div>
                      <select
                        disabled={commForm.sameAsPresent}
                        value={commForm.permanentAddress.country || 'India'}
                        onChange={(e) =>
                          setCommForm({
                            ...commForm,
                            permanentAddress: { ...commForm.permanentAddress, country: e.target.value },
                          })
                        }
                      >
                        <option value="India">India</option>
                        <option value="United States">United States</option>
                        <option value="United Kingdom">United Kingdom</option>
                      </select>
                    </div>
                    <div className="pf-field">
                      <div className="pf-label-row"><label>State Name <span className="req">*</span></label></div>
                      <select
                        disabled={commForm.sameAsPresent}
                        value={commForm.permanentAddress.state || ''}
                        onChange={(e) =>
                          setCommForm({
                            ...commForm,
                            permanentAddress: { ...commForm.permanentAddress, state: e.target.value },
                          })
                        }
                      >
                        <option value="">-- select --</option>
                        {INDIAN_STATES.map((state) => (
                          <option key={state} value={state}>{state}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="pf-two-mini">
                    <div className="pf-field">
                      <div className="pf-label-row"><label>City <span className="req">*</span></label></div>
                      <input
                        type="text"
                        disabled={commForm.sameAsPresent}
                        value={commForm.permanentAddress.city || ''}
                        onChange={(e) =>
                          setCommForm({
                            ...commForm,
                            permanentAddress: { ...commForm.permanentAddress, city: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="pf-field">
                      <div className="pf-label-row">
                        <label>Pincode <span className="req">*</span></label>
                        <span className="char-count">
                          {(commForm.permanentAddress.pincode || '').length}/6
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={6}
                        disabled={commForm.sameAsPresent}
                        value={commForm.permanentAddress.pincode || ''}
                        onChange={(e) =>
                          setCommForm({
                            ...commForm,
                            permanentAddress: { ...commForm.permanentAddress, pincode: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sub-tab 1.3: Education Details */}
          {profileSubTab === 'education' && (
            <div className="pf-edu-section">
              <div className="pf-section-bar">
                <h4>Past Education</h4>
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  onClick={() => {
                    setEduEditingId(null);
                    setEduDraft({ graduationType: 'UG', degree: '', year: '', score: '' });
                    setEduFormOpen((v) => !v);
                  }}
                >
                  <Plus size={13} /> Add education
                </button>
              </div>

              {eduFormOpen && (
                <form className="pf-inline-form" onSubmit={handleSaveEducation}>
                  <select
                    value={eduDraft.graduationType}
                    onChange={(e) => setEduDraft({ ...eduDraft, graduationType: e.target.value })}
                  >
                    {GRADUATION_OPTIONS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Education Degree (e.g. Computer Science)"
                    value={eduDraft.degree}
                    onChange={(e) => setEduDraft({ ...eduDraft, degree: e.target.value })}
                    required
                  />
                  <input
                    type="text"
                    placeholder="Year of Passing"
                    value={eduDraft.year}
                    onChange={(e) => setEduDraft({ ...eduDraft, year: e.target.value })}
                    required
                  />
                  <input
                    type="text"
                    placeholder="Scoring Value (e.g. 85%)"
                    value={eduDraft.score}
                    onChange={(e) => setEduDraft({ ...eduDraft, score: e.target.value })}
                    required
                  />
                  <button type="submit" className="btn-primary btn-sm-pad">
                    {eduEditingId ? 'Update' : 'Add'}
                  </button>
                  <button type="button" className="btn-outline btn-sm" onClick={() => setEduFormOpen(false)}>
                    <X size={13} />
                  </button>
                </form>
              )}

              <table className="hrms-table pf-soft-table">
                <thead>
                  <tr>
                    <th>Graduation Type</th>
                    <th>Education Degree</th>
                    <th>Year of Passing</th>
                    <th>Scoring Value</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {educationList.map((edu) => (
                    <tr key={edu.id}>
                      <td><strong>{edu.graduationType}</strong></td>
                      <td><strong>{edu.degree}</strong></td>
                      <td>{edu.year}</td>
                      <td>{edu.score}</td>
                      <td>
                        <div className="pf-row-actions">
                          <button
                            type="button"
                            className="btn-outline btn-xs"
                            onClick={() =>
                              onShowToast(
                                `${edu.graduationType} · ${edu.degree} (${edu.year}) — Score: ${edu.score}`
                              )
                            }
                          >
                            <Eye size={12} /> View
                          </button>
                          <button
                            type="button"
                            className="btn-outline btn-xs"
                            onClick={() => {
                              setEduEditingId(edu.id);
                              setEduDraft({
                                graduationType: edu.graduationType,
                                degree: edu.degree,
                                year: edu.year,
                                score: edu.score,
                              });
                              setEduFormOpen(true);
                            }}
                          >
                            <Pencil size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn-outline btn-xs"
                            onClick={() => {
                              const next = educationList.filter((item) => item.id !== edu.id);
                              setEducationList(next);
                              onSaveProfile({ education: next });
                              onShowToast(`Removed ${edu.degree}`);
                            }}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: BANK DETAILS */}
      {sectionTab === 'bank' && (
        <div className="hrms-card pf-panel-card">
          <div className="pf-top-header">
            <div>
              <h3 className="pf-page-title">My Bank</h3>
              <p className="pf-meta-line">
                Name : {persona.name} ~ Code : {persona.id}
              </p>
            </div>
            <div className="module-actions-row">
              <button
                type="button"
                className="btn-outline btn-sm"
                onClick={() => {
                  setBankEditingId(null);
                  setBankDraft({ bankName: '', accountNo: '', ifsc: '', branch: '', isDefault: false });
                  setBankFormOpen((v) => !v);
                }}
              >
                <Plus size={13} /> Add Bank
              </button>
              <button
                type="button"
                className="btn-primary btn-sm-pad"
                onClick={() => {
                  onSaveProfile({ bankAccounts: bankList });
                  onShowToast('Bank details saved');
                }}
              >
                <Save size={14} /> Save
              </button>
            </div>
          </div>

          {bankFormOpen && (
            <form className="pf-inline-form" onSubmit={handleSaveBank}>
              <input
                type="text"
                placeholder="Bank Name (e.g. AXIS BANK)"
                value={bankDraft.bankName}
                onChange={(e) => setBankDraft({ ...bankDraft, bankName: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Account No."
                value={bankDraft.accountNo}
                onChange={(e) => setBankDraft({ ...bankDraft, accountNo: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="IFSC Code"
                value={bankDraft.ifsc}
                onChange={(e) => setBankDraft({ ...bankDraft, ifsc: e.target.value.toUpperCase() })}
                required
              />
              <label className="pf-inline-check">
                <input
                  type="checkbox"
                  checked={bankDraft.isDefault}
                  onChange={(e) => setBankDraft({ ...bankDraft, isDefault: e.target.checked })}
                />
                <span>Default</span>
              </label>
              <button type="submit" className="btn-primary btn-sm-pad">
                {bankEditingId ? 'Update' : 'Add'}
              </button>
              <button type="button" className="btn-outline btn-sm" onClick={() => setBankFormOpen(false)}>
                <X size={13} />
              </button>
            </form>
          )}

          <table className="hrms-table pf-soft-table">
            <thead>
              <tr>
                <th>Bank Name</th>
                <th>Account No.</th>
                <th>IFSC Code</th>
                <th>Is Default</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {bankList.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.bankName}</strong></td>
                  <td><strong>{b.accountNo}</strong></td>
                  <td>{b.ifsc}</td>
                  <td>{b.isDefault ? 'Yes' : 'No'}</td>
                  <td>
                    <span className="pf-approved-pill">{b.status || 'Approved'}</span>
                  </td>
                  <td>
                    <div className="pf-row-actions">
                      <button
                        type="button"
                        className="btn-outline btn-xs"
                        onClick={() => {
                          setBankEditingId(b.id);
                          setBankDraft({
                            bankName: b.bankName,
                            accountNo: b.accountNo,
                            ifsc: b.ifsc,
                            branch: b.branch || '',
                            isDefault: b.isDefault,
                          });
                          setBankFormOpen(true);
                        }}
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn-outline btn-xs"
                        onClick={() => {
                          if (bankList.length <= 1) {
                            onShowToast('At least one primary salary bank account is required');
                            return;
                          }
                          const next = bankList.filter((item) => item.id !== b.id);
                          setBankList(next);
                          onSaveProfile({ bankAccounts: next });
                          onShowToast(`Removed ${b.bankName}`);
                        }}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pf-statutory-strip">
            <span>PAN: <strong>{persona.bank?.pan}</strong></span>
            <span>UAN (PF): <strong>{persona.bank?.uan}</strong></span>
            <span>PF No: <strong>{persona.pfNumber}</strong></span>
          </div>
        </div>
      )}

      {/* SECTION 3: FAMILY DETAILS */}
      {sectionTab === 'family' && (
        <div className="hrms-card pf-panel-card">
          <div className="pf-top-header">
            <div>
              <h3 className="pf-page-title">Family Details</h3>
              <p className="pf-meta-line">
                Name : {persona.name} ~ Code : {persona.id}
              </p>
            </div>
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={() => setFamilyFormOpen((v) => !v)}
            >
              <Plus size={13} /> Add Member
            </button>
          </div>

          {familyFormOpen && (
            <form className="pf-inline-form" onSubmit={handleSaveFamily}>
              <input
                type="text"
                placeholder="Member Full Name"
                value={familyDraft.name}
                onChange={(e) => setFamilyDraft({ ...familyDraft, name: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Relationship (e.g. Spouse)"
                value={familyDraft.relation}
                onChange={(e) => setFamilyDraft({ ...familyDraft, relation: e.target.value })}
                required
              />
              <BirthDatePicker
                placeholder="Date of birth"
                value={familyDraft.dob}
                onChange={(dob) => setFamilyDraft({ ...familyDraft, dob })}
              />
              <input
                type="text"
                placeholder="Contact"
                value={familyDraft.contact}
                onChange={(e) => setFamilyDraft({ ...familyDraft, contact: e.target.value })}
              />
              <label className="pf-inline-check">
                <input
                  type="checkbox"
                  checked={familyDraft.nominee}
                  onChange={(e) => setFamilyDraft({ ...familyDraft, nominee: e.target.checked })}
                />
                <span>Nominee</span>
              </label>
              <button type="submit" className="btn-primary btn-sm-pad">Add</button>
              <button type="button" className="btn-outline btn-sm" onClick={() => setFamilyFormOpen(false)}>
                <X size={13} />
              </button>
            </form>
          )}

          <table className="hrms-table pf-soft-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Relationship</th>
                <th>Date of Birth</th>
                <th>Contact</th>
                <th>Nominee Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {familyList.map((f, idx) => (
                <tr key={`${f.name}-${idx}`}>
                  <td><strong>{f.name}</strong></td>
                  <td>{f.relation}</td>
                  <td>{f.dob || '—'}</td>
                  <td>{f.contact || '—'}</td>
                  <td>
                    <span className={f.nominee ? 'pill-green' : 'pill-muted'}>
                      {f.nominee ? 'Primary Nominee' : 'Dependent'}
                    </span>
                  </td>
                  <td>
                    <div className="pf-row-actions">
                      <button
                        type="button"
                        className="btn-outline btn-xs"
                        onClick={() => {
                          const next = familyList.map((item, i) =>
                            i === idx ? { ...item, nominee: !item.nominee } : item
                          );
                          setFamilyList(next);
                          onSaveProfile({ family: next });
                        }}
                      >
                        Toggle Nominee
                      </button>
                      <button
                        type="button"
                        className="btn-outline btn-xs"
                        onClick={() => {
                          const next = familyList.filter((_, i) => i !== idx);
                          setFamilyList(next);
                          onSaveProfile({ family: next });
                        }}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SECTION 4: DOCUMENTS (Personal Documents | Official Documents) */}
      {sectionTab === 'documents' && (
        <DocumentsSectionPanel
          documents={getPersonalDocuments(persona)}
          onOpenDoc={onOpenDoc}
          onShowToast={onShowToast}
          onSaveDocuments={(nextDocs) => onSaveProfile({ personalDocuments: nextDocs })}
          onSaveDocs={() => onShowToast('Document settings saved')}
        />
      )}
    </div>
  );
}
