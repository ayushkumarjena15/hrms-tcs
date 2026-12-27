import React, { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  CreditCard,
  FileCheck,
  HelpCircle,
  Laptop,
  MessageSquareHeart,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import DecisionNote from '../../components/common/DecisionNote';
import { isApproverRole } from '../../data/roles';
import { HELPDESK_FAQS } from '../../data/guides';

export function RequestsView({
  personaKey = 'employee',
  currentEmployeeId = '',
  hrRequests = [],
  onOpenRaiseRequest,
  onResolveRequest,
}) {
  const isApprover = isApproverRole(personaKey) && Boolean(onResolveRequest);
  const onlyOwn = personaKey === 'employee';
  const [catFilter, setCatFilter] = useState('All');

  const categories = ['All', 'Grievance', 'Laptop / IT Asset', 'ID Card Replacement', 'Address Proof Letter'];
  const filtered = hrRequests.filter((r) => catFilter === 'All' || r.category === catFilter);

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>HR Requests — Grievances, Laptop / IT Assets &amp; ID Cards</h2>
          <p>
            Dedicated request desk for confidential Grievances, Laptop / IT support, Access ID Cards, and Official Letters.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => onOpenRaiseRequest()}>
          <FileCheck size={15} /> Raise New HR / IT / Grievance Request
        </button>
      </div>

      <div className="request-category-tiles">
        <button type="button" className="req-cat-tile" onClick={() => onOpenRaiseRequest('Grievance')}>
          <ShieldAlert size={18} className="txt-red" />
          <div>
            <strong>File Confidential Grievance</strong>
            <span>Goes only to your reporting manager</span>
          </div>
        </button>
        <button type="button" className="req-cat-tile" onClick={() => onOpenRaiseRequest('Laptop / IT Asset')}>
          <Laptop size={18} className="txt-blue" />
          <div>
            <strong>Laptop / IT Asset Issue</strong>
            <span>Your manager or HR Admin helps you</span>
          </div>
        </button>
        <button type="button" className="req-cat-tile" onClick={() => onOpenRaiseRequest('ID Card Replacement')}>
          <CreditCard size={18} className="txt-green" />
          <div>
            <strong>ID Card / Access Badge</strong>
            <span>New RFID badge or replacement</span>
          </div>
        </button>
      </div>

      <div className="hrms-card">
        <div className="card-head">
          <h3>{onlyOwn ? 'My Tickets' : 'Active Tickets'} ({filtered.length})</h3>
          <div className="filter-chips">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={catFilter === cat ? 'chip active' : 'chip'}
                onClick={() => setCatFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll-wrap">
          <table className="hrms-table">
          <thead>
            <tr>
              <th>Ticket ID</th>
              {!onlyOwn && <th>Employee</th>}
              <th>Category</th>
              <th>Subject &amp; Details</th>
              <th>Priority</th>
              <th>Submitted</th>
              <th>Status</th>
              {isApprover && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((req) => (
              <tr key={req.id}>
                <td><strong>{req.id}</strong></td>
                {!onlyOwn && <td>{req.employeeName}</td>}
                <td><span className="pill-blue-soft">{req.category}</span></td>
                <td>
                  <strong>{req.subject}</strong>
                  {req.details && <div className="muted-xs">{req.details}</div>}
                </td>
                <td>
                  <span className={req.priority === 'High' || req.priority === 'Urgent' ? 'pill-amber' : 'pill-slate'}>
                    {req.priority}
                  </span>
                </td>
                <td>{req.createdAt}</td>
                <td>
                  <span className={req.status === 'Resolved' ? 'pill-green' : 'pill-amber'}>
                    {req.status}
                  </span>
                  <DecisionNote item={req} verb="Resolved" />
                </td>
                {isApprover && (
                  <td>
                    {req.status !== 'Resolved' && req.employeeId === currentEmployeeId ? (
                      <span className="muted-sm">Your own request</span>
                    ) : req.status !== 'Resolved' ? (
                      <button
                        type="button"
                        className="btn-xs btn-approve"
                        onClick={() => onResolveRequest(req.id)}
                      >
                        <CheckCircle2 size={13} /> Resolve
                      </button>
                    ) : (
                      <span className="muted-sm">Completed</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function HelpDeskView({
  persona,
  leaveBalances = [],
  attendanceConfig,
  onRaiseTicketFromBot,
  onOpenRaiseRequest,
  onOpenApplyLeave,
  onNavigate,
}) {
  const [tab, setTab] = useState('chatbot'); // 'chatbot' | 'faqs'
  const [faqSearch, setFaqSearch] = useState('');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'm-1',
      sender: 'bot',
      text: `Hello ${persona?.name || 'there'}! I am the HR assistant. Ask me about your leave balance, a wrong punch, payslips or tax. I can also open the leave form or send a laptop or grievance request for you.`,
      actionLabel: 'Check My Leave Balances',
      actionType: 'check-balance',
    },
  ]);

  const handleBotReply = (queryText) => {
    const q = String(queryText || '').trim();
    const lower = q.toLowerCase();
    let reply = '';
    let actionLabel = null;
    let actionType = null;

    if (lower.includes('leave') && lower.includes('balance')) {
      const summary = leaveBalances
        .map((b) => `${b.code}: ${(Number(b.total) + Number(b.carryForward || 0) - Number(b.used)).toFixed(1)}d left`)
        .join(' · ');
      reply = `Your leave balance: ${summary}.`;
      actionLabel = 'Open Leave Tracker';
      actionType = 'nav-leaves';
    } else if (/punch|attendance|regulari|check.?in|check.?out/.test(lower)) {
      reply = attendanceConfig?.regularizationEnabled
        ? 'Wrong or missed punch? Open Attendance, choose the day under Correct a Punch and give the right time. Your reporting manager or HR Admin accepts or rejects it.'
        : 'Attendance correction is turned off in your company. Please talk to HR Admin.';
      actionLabel = 'Open Attendance';
      actionType = 'nav-attendance';
    } else if (lower.includes('payslip') || lower.includes('tax slip')) {
      reply = 'Open Payroll, choose the month under Payslip or Tax Slip, and press Download PDF. You can download your own slips only.';
      actionLabel = 'Open Payslip';
      actionType = 'nav-payslip';
    } else if (lower.includes('proof')) {
      reply = 'Open Tax Proofs and add one file for each claim by 15 January. HR Admin approves it or sends it back with a reason.';
      actionLabel = 'Open Tax Proofs';
      actionType = 'nav-proofs';
    } else if (lower.includes('tax') || lower.includes('regime')) {
      reply = 'The Tax Calculator compares the new and the old regime for the year 1 April to 31 March.';
      actionLabel = 'Open Tax Calculator';
      actionType = 'nav-tax';
    } else if (lower.includes('apply') && lower.includes('leave')) {
      reply = 'I can open the leave form for you. Your reporting manager or HR Admin accepts it.';
      actionLabel = 'Open Leave Form';
      actionType = 'open-leave-modal';
    } else if (/grievance|complain|harass|bully|abuse/.test(lower)) {
      // Never sent from the chat: the form first shows who will read it.
      reply = 'I can open the grievance form for you. It goes only to your reporting manager. If you have none, it goes to HR Admin.';
      actionLabel = 'Open Grievance Form';
      actionType = 'open-grievance';
    } else if (lower.includes('laptop') || lower.includes('id card') || lower.includes('ticket')) {
      const category = lower.includes('id card') ? 'ID Card Replacement' : 'Laptop / IT Asset';
      onRaiseTicketFromBot?.({
        category,
        subject: `Help Desk: ${q.slice(0, 60)}`,
        details: `Sent from the Help Desk chat by ${persona?.name || 'Employee'}`,
        priority: lower.includes('urgent') ? 'High' : 'Normal',
      });
      reply = `Done! I sent a "${category}" request to your reporting manager and HR Admin.`;
      actionLabel = 'View My HR Tickets';
      actionType = 'nav-requests';
    } else if (lower.includes('download') || lower.includes('screenshot')) {
      reply =
        'You can download your own payslip and tax slip in Payroll. Other documents and policies can only be viewed on the website.';
      actionLabel = 'Open Digital ID';
      actionType = 'nav-digital-id';
    } else if (lower.includes('offboard') || lower.includes('resign')) {
      reply =
        'A resignation is approved first by your reporting manager, then by HR Admin.';
      actionLabel = 'Open Offboarding';
      actionType = 'nav-offboarding';
    } else {
      reply = 'I can help with leave balance, applying for leave, a wrong punch, tax, payslips, resignation, and laptop or grievance requests. More answers are in the FAQ tab.';
    }

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: q },
      { id: `b-${Date.now() + 1}`, sender: 'bot', text: reply, actionLabel, actionType },
    ]);
  };

  const triggerBotAction = (actionType) => {
    if (actionType === 'check-balance') handleBotReply('Check my leave balance');
    else if (actionType === 'open-leave-modal') onOpenApplyLeave?.();
    else if (actionType === 'nav-leaves') onNavigate?.('leaves');
    else if (actionType === 'nav-requests') onNavigate?.('requests');
    else if (actionType === 'nav-digital-id') onNavigate?.('digital-id');
    else if (actionType === 'nav-offboarding') onNavigate?.('offboarding');
    else if (actionType === 'nav-attendance') onNavigate?.('attendance');
    else if (actionType === 'nav-tax') onNavigate?.('payroll', 'calculator');
    else if (actionType === 'nav-payslip') onNavigate?.('payroll', 'payslip');
    else if (actionType === 'open-grievance') onOpenRaiseRequest?.('Grievance');
    else if (actionType === 'nav-proofs') onNavigate?.('payroll', 'proofs');
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    handleBotReply(input);
    setInput('');
  };

  const filteredFaqs = HELPDESK_FAQS.filter(
    (f) =>
      !faqSearch.trim() ||
      f.question.toLowerCase().includes(faqSearch.toLowerCase()) ||
      f.answer.toLowerCase().includes(faqSearch.toLowerCase())
  );

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Help Desk</h2>
          <p>Ask the assistant, or read the common questions and answers.</p>
        </div>
        <div className="subtab-bar">
          <button type="button" className={tab === 'chatbot' ? 'subtab-btn active' : 'subtab-btn'} onClick={() => setTab('chatbot')}>
            <Bot size={14} /> Assistant
          </button>
          <button type="button" className={tab === 'faqs' ? 'subtab-btn active' : 'subtab-btn'} onClick={() => setTab('faqs')}>
            <HelpCircle size={14} /> FAQs ({HELPDESK_FAQS.length})
          </button>
        </div>
      </div>

      {tab === 'chatbot' ? (
        <div className="hrms-card chatbot-shell">
          <div className="card-head">
            <h3><Sparkles size={16} className="txt-blue" /> HR Assistant</h3>
            <div className="chatbot-quick-chips">
              <button type="button" className="btn-outline btn-xs" onClick={() => handleBotReply('Check my leave balance')}>
                Leave Balance
              </button>
              <button type="button" className="btn-outline btn-xs" onClick={() => handleBotReply('I punched at the wrong time')}>
                Wrong Punch
              </button>
              <button type="button" className="btn-outline btn-xs" onClick={() => handleBotReply('How do I download my payslip?')}>
                Payslip Downloads
              </button>
              <button type="button" className="btn-outline btn-xs" onClick={() => handleBotReply('Compare the tax regimes')}>
                Old or New Tax
              </button>
            </div>
          </div>

          <div className="chatbot-messages">
            {messages.map((m) => (
              <div key={m.id} className={`chat-bubble ${m.sender}`}>
                <div className="chat-bubble-sender">
                  {m.sender === 'bot' ? <Bot size={14} /> : <MessageSquareHeart size={14} />}
                  <strong>{m.sender === 'bot' ? 'HR Assistant' : persona?.name || 'You'}</strong>
                </div>
                <p>{m.text}</p>
                {m.actionLabel && (
                  <button
                    type="button"
                    className="btn-primary btn-xs-pad"
                    onClick={() => triggerBotAction(m.actionType)}
                  >
                    {m.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>

          <form className="chatbot-input-bar" data-untracked onSubmit={handleSend}>
            <input
              type="text"
              placeholder='Ask a question, e.g. "Check my leave balance"'
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn-primary">
              <Send size={15} /> Send
            </button>
          </form>
        </div>
      ) : (
        <div className="role-stack">
          <div className="hrms-card">
            <input
              type="text"
              placeholder="Search Help Desk FAQs (Security, Leave, Payroll Tax, Offboarding)..."
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
              className="faq-search-input"
            />
          </div>
          {filteredFaqs.map((faq) => (
            <div key={faq.id} className="hrms-card faq-card">
              <div className="card-head">
                <h4>{faq.question}</h4>
                <span className="pill-blue-soft">{faq.category}</span>
              </div>
              <p className="muted-sm">{faq.answer}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
