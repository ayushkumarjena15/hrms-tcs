import React, { useState, useEffect } from 'react';
import { X, Search, Megaphone, Upload, Trash2 } from 'lucide-react';
import { COMPANY_POLICIES, EMPLOYEE_DOCUMENTS } from '../../data/mockHrmsData';

export function GlobalSearchModal({
  open,
  personaKey = 'employee',
  onClose,
  onNavigate,
  onOpenPolicy,
  onOpenDoc,
  policies = COMPANY_POLICIES,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  if (!open) return null;

  const items = [
    { label: 'Dashboard Overview', category: 'Page', action: () => onNavigate('dashboard') },
    { label: 'Organization Hierarchy (Org Chart)', category: 'Page', action: () => onNavigate('org-chart') },
    { label: 'Punch In / Punch Out', category: 'Page', action: () => onNavigate('punch') },
    { label: 'Attendance Calendar & Logs', category: 'Page', action: () => onNavigate('attendance-calendar') },
    ...(personaKey !== 'super_admin'
      ? [{ label: 'Leave Tracker & Balances', category: 'Page', action: () => onNavigate('leave') }]
      : []),
    { label: 'Digital ID Card', category: 'Page', action: () => onNavigate('digital-id') },
    { label: 'Personal Information (Profile, Bank, Family & Documents)', category: 'Page', action: () => onNavigate('personal-profile') },
    ...(personaKey !== 'super_admin'
      ? [
          { label: 'Payslips & Salary Breakdown', category: 'Page', action: () => onNavigate('payslips') },
          { label: 'Tax & Investments (80C / Regime)', category: 'Page', action: () => onNavigate('tax') },
          { label: 'Reimbursements & Claims', category: 'Page', action: () => onNavigate('reimbursements') },
          { label: 'Company Policies & Acknowledgements', category: 'Page', action: () => onNavigate('policy') },
        ]
      : []),
    { label: 'Ayush Kumar Jena (EMP1001 · Software Engineer)', category: 'Employee', action: () => onNavigate('personal-profile') },
    { label: 'Siddharth Roy (Backend Engineer)', category: 'Employee', action: () => onNavigate('celebrations') },
    { label: 'Sneha Kulkarni (3 Years Anniversary)', category: 'Employee', action: () => onNavigate('celebrations') },
    ...EMPLOYEE_DOCUMENTS.map((d) => ({
      label: d.title,
      category: 'Document',
      action: () => onOpenDoc(d),
    })),
    ...(personaKey !== 'super_admin'
      ? policies.map((p) => ({
          label: `${p.title} (${p.category})`,
          category: 'Policy',
          action: () => onOpenPolicy(p),
        }))
      : []),
  ];

  const filtered = items.filter(
    (item) =>
      item.label.toLowerCase().includes(query.trim().toLowerCase()) ||
      item.category.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="search-modal-input-row">
          <Search size={18} className="muted-ico" />
          <input
            autoFocus
            type="text"
            placeholder="Search employees, documents, policies, pages..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="search-results">
          {filtered.length === 0 ? (
            <div className="empty-search">No matching employees, documents, or pages found.</div>
          ) : (
            filtered.slice(0, 10).map((item, idx) => (
              <button
                key={idx}
                type="button"
                className="search-result-row"
                onClick={() => {
                  item.action();
                  onClose();
                }}
              >
                <span>{item.label}</span>
                <span className="sr-tag">{item.category}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function AnnouncementsModal({
  open,
  onClose,
  announcements = [],
  canManage = false,
  onDeleteAnnouncement,
  onOpenPostAnnouncement,
}) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <Megaphone size={18} className="txt-blue" />
            <h3>Notice Board &amp; Announcements</h3>
          </div>
          <div className="action-btn-group">
            {canManage && onOpenPostAnnouncement && (
              <button
                type="button"
                className="btn-primary btn-xs-pad"
                onClick={() => {
                  onClose();
                  onOpenPostAnnouncement();
                }}
              >
                Upload Notice
              </button>
            )}
            <button type="button" className="icon-btn-sm" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="ann-list">
          {announcements.length === 0 ? (
            <div className="admin-empty-box">No announcements posted yet.</div>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="ann-card">
                <div className="ann-top">
                  <span className="pill-blue-soft">{a.tag}</span>
                  <div className="action-btn-group">
                    <span className="ann-date">{a.date}</span>
                    {canManage && onDeleteAnnouncement && (
                      <button
                        type="button"
                        className="btn-outline btn-xs btn-danger-ghost"
                        onClick={() => onDeleteAnnouncement(a.id)}
                        title="Delete announcement"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
                {a.imageUrl && (
                  <div className="ann-poster-preview">
                    <img src={a.imageUrl} alt={a.title} />
                  </div>
                )}
                <h4>{a.title}</h4>
                <p>{a.body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function PostAnnouncementModal({ open, onClose, onSubmit }) {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('HR Notice');
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');

  if (!open) return null;

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError('');
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      setFileError('Please select a PNG, JPG, WebP, or GIF image.');
      e.target.value = '';
      return;
    }
    if (file.size > 500 * 1024) {
      setFileError('Image must be 500 KB or smaller.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageUrl(String(reader.result || ''));
      setFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit({ title: title.trim(), tag, body: body.trim(), imageUrl });
    setTitle('');
    setBody('');
    setImageUrl('');
    setFileName('');
    setFileError('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-wrap">
            <Megaphone size={18} className="txt-blue" />
            <h3>Upload / Post Notice Board</h3>
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Notice Title
            <input
              type="text"
              placeholder="e.g., Updated Office Safety Guidelines or Townhall"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>
          <label>
            Category Tag
            <select value={tag} onChange={(e) => setTag(e.target.value)}>
              <option>HR Notice</option>
              <option>Safety &amp; Rules</option>
              <option>Conduct</option>
              <option>Policy Update</option>
              <option>Wellness</option>
              <option>Company Event</option>
            </select>
          </label>
          <label>
            Notice Details / Rule Description
            <textarea
              rows="3"
              placeholder="Write the notice board announcement or regulation details..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
            />
          </label>
          <div className="policy-pdf-upload-box">
            <div>
              <strong>Upload Notice Poster Image (Optional)</strong>
              <span>{fileName || 'Appears in scrolling Notice Board & Announcements (PNG/JPG/WebP, max 500 KB)'}</span>
              {fileError && <span className="txt-red" style={{ display: 'block' }}>{fileError}</span>}
            </div>
            <div className="pf-doc-actions">
              <label className="btn-outline btn-sm pf-pdf-upload-lbl">
                <Upload size={13} /> {imageUrl ? 'Replace Image' : 'Upload Poster'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  hidden
                  onChange={handleImagePick}
                />
              </label>
              {imageUrl && (
                <button
                  type="button"
                  className="btn-outline btn-xs"
                  onClick={() => {
                    setImageUrl('');
                    setFileName('');
                    setFileError('');
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
          {imageUrl && (
            <div className="ann-poster-preview">
              <img src={imageUrl} alt={title || 'Notice preview'} />
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Publish to Notice Board
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
