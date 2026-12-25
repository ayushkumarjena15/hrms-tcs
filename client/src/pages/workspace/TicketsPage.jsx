import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ImagePlus, Image as ImageIcon, LifeBuoy, Send, X } from 'lucide-react';
import { ROLE_META } from '../../data/demoAccounts';
import { readScreenshot } from '../../utils/screenshot';

const STATUSES = ['Open', 'In Progress', 'Resolved'];
const STATUS_PILL = { Open: 'pill-amber', 'In Progress': 'pill-blue-soft', Resolved: 'pill-green' };

const formatTime = (ms) =>
  new Date(ms).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function RaiseTicketForm({ onRaise, onShowToast }) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [screenshot, setScreenshot] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const addPicture = async (file) => {
    setError('');
    try {
      setScreenshot(await readScreenshot(file));
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePaste = (e) => {
    const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
    if (!file) return;
    e.preventDefault();
    addPicture(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError('');
    try {
      await onRaise({ subject, message, screenshot });
      setSubject('');
      setMessage('');
      setScreenshot('');
      onShowToast('Ticket sent to the Super Admin.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="hrms-card modal-form ticket-form" onSubmit={handleSubmit} onPaste={handlePaste}>
      <h3>Raise a new ticket</h3>
      <label>
        Subject
        <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} placeholder="What is the problem?" required />
      </label>
      <label>
        Message
        <textarea
          rows="5"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={3000}
          placeholder="Write what happened and on which page"
          required
        />
      </label>

      {screenshot ? (
        <div className="ticket-shot">
          <img src={screenshot} alt="Your screenshot" />
          <button type="button" className="btn-outline btn-xs" onClick={() => setScreenshot('')}>
            <X size={12} /> Remove screenshot
          </button>
        </div>
      ) : (
        <label className="ticket-drop">
          <ImagePlus size={20} className="txt-blue" />
          <span>
            <strong>Add a screenshot</strong> (optional)
            <small>Choose a picture, or paste it here with Ctrl + V</small>
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="ticket-file"
            onChange={(e) => {
              if (e.target.files?.[0]) addPicture(e.target.files[0]);
              e.target.value = '';
            }}
          />
        </label>
      )}

      {error && <p className="ticket-error" role="alert">{error}</p>}
      <button type="submit" className="btn-primary" disabled={sending || !subject.trim() || !message.trim()}>
        <Send size={14} /> {sending ? 'Sending...' : 'Send Ticket'}
      </button>
    </form>
  );
}

function AnswerForm({ ticket, onUpdate, onShowToast }) {
  const [status, setStatus] = useState(ticket.status);
  const [reply, setReply] = useState(ticket.reply);
  const [saving, setSaving] = useState(false);
  const changed = status !== ticket.status || reply.trim() !== ticket.reply;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdate(ticket.id, { status, reply });
      onShowToast(`Ticket #${ticket.id} saved.`);
    } catch (err) {
      onShowToast(err.message, 'info');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="ticket-answer modal-form" onSubmit={handleSubmit}>
      <textarea
        rows="2"
        value={reply}
        maxLength={3000}
        onChange={(e) => setReply(e.target.value)}
        placeholder={`Reply to ${ticket.raisedBy}`}
        aria-label={`Reply to ticket ${ticket.id}`}
      />
      <div className="ticket-answer-row">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={`Status of ticket ${ticket.id}`}>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button type="submit" className="btn-primary" disabled={!changed || saving}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  );
}

/** The Super Admin reads and answers every ticket. Everyone else raises tickets and follows their own. */
export default function TicketsPage({ isSuperAdmin, tickets, error, onRefresh, onRaise, onUpdate, onLoadScreenshot, onShowToast }) {
  const [filter, setFilter] = useState('All');
  const [picture, setPicture] = useState(null);

  useEffect(() => {
    onRefresh();
  }, [onRefresh]);

  const openPicture = async (ticket) => {
    try {
      setPicture({ ticket, src: await onLoadScreenshot(ticket.id) });
    } catch (err) {
      onShowToast(err.message, 'info');
    }
  };

  const shown = tickets.filter((t) => filter === 'All' || t.status === filter);
  const severalCompanies = new Set(tickets.map((t) => t.companyName)).size > 1;

  const list = (
    <div className="hrms-card">
      <div className="card-head">
        <h3>{isSuperAdmin ? 'All tickets' : 'My tickets'}</h3>
        <div className="filter-chips">
          {['All', ...STATUSES].map((s) => (
            <button key={s} type="button" className={filter === s ? 'chip active' : 'chip'} onClick={() => setFilter(s)}>
              {s} ({s === 'All' ? tickets.length : tickets.filter((t) => t.status === s).length})
            </button>
          ))}
        </div>
      </div>
      {error && <p className="ticket-error" role="alert">{error}</p>}
      {shown.length === 0 && !error && <div className="admin-empty-box">No tickets here.</div>}
      <div className="ticket-list">
        {shown.map((t) => (
          <article key={t.id} className="ticket-card">
            <div className="ticket-top">
              <strong>#{t.id} · {t.subject}</strong>
              <span className={STATUS_PILL[t.status]}>
                {t.status === 'Resolved' ? <CheckCircle2 size={12} /> : <Clock size={12} />} {t.status}
              </span>
            </div>
            <p className="ticket-meta">
              {isSuperAdmin && `${t.raisedBy} (${t.employeeId}) · ${ROLE_META[t.raisedRole]?.shortLabel || t.raisedRole} · `}
              {isSuperAdmin && severalCompanies && `${t.companyName} · `}
              {formatTime(t.createdAt)}
            </p>
            <p className="ticket-text">{t.message}</p>
            {t.hasScreenshot && (
              <button type="button" className="btn-outline btn-xs" onClick={() => openPicture(t)}>
                <ImageIcon size={12} /> View screenshot
              </button>
            )}
            {isSuperAdmin ? (
              <AnswerForm key={t.updatedAt} ticket={t} onUpdate={onUpdate} onShowToast={onShowToast} />
            ) : (
              t.reply && (
                <div className="ticket-reply">
                  <strong>Reply from Super Admin</strong>
                  <p className="ticket-text">{t.reply}</p>
                </div>
              )
            )}
          </article>
        ))}
      </div>
    </div>
  );

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2><LifeBuoy size={20} className="txt-blue" /> Support Tickets</h2>
          <p>
            {isSuperAdmin
              ? 'Problems reported by employees, managers and HR Admin.'
              : 'Report a problem to the Super Admin. Only you and the Super Admin can see it.'}
          </p>
        </div>
      </div>

      {isSuperAdmin ? (
        list
      ) : (
        <div className="ticket-columns">
          <RaiseTicketForm onRaise={onRaise} onShowToast={onShowToast} />
          {list}
        </div>
      )}

      {picture && (
        <div className="modal-backdrop" onClick={() => setPicture(null)}>
          <div className="modal-box ticket-picture" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>#{picture.ticket.id} · {picture.ticket.subject}</h3>
              <button type="button" className="icon-btn-sm" onClick={() => setPicture(null)} aria-label="Close screenshot">
                <X size={16} />
              </button>
            </div>
            <img src={picture.src} alt={`Screenshot of ticket ${picture.ticket.id}`} />
          </div>
        </div>
      )}
    </div>
  );
}
