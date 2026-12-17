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
import { isApproverRole } from '../../data/demoAccounts';
import { HELPDESK_FAQS } from '../../data/mockHrmsData';

export function RequestsView({
  personaKey = 'employee',
  hrRequests = [],
  onOpenRaiseRequest,
  onResolveRequest,
}) {
  const isApprover = isApproverRole(personaKey);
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
        <button type="button" className="btn-primary" onClick={onOpenRaiseRequest}>
          <FileCheck size={15} /> Raise New HR / IT / Grievance Request
        </button>
      </div>

      <div className="request-category-tiles">
        <button type="button" className="req-cat-tile" onClick={onOpenRaiseRequest}>
          <ShieldAlert size={18} className="txt-red" />
          <div>
            <strong>File Confidential Grievance</strong>
            <span>Escalated directly to HR Admin</span>
          </div>
        </button>
        <button type="button" className="req-cat-tile" onClick={onOpenRaiseRequest}>
          <Laptop size={18} className="txt-blue" />
          <div>
            <strong>Laptop / IT Asset Issue</strong>
            <span>Routed to Operations Admin</span>
          </div>
        </button>
        <button type="button" className="req-cat-tile" onClick={onOpenRaiseRequest}>
          <CreditCard size={18} className="txt-green" />
          <div>
            <strong>ID Card / Access Badge</strong>
            <span>New RFID badge or replacement</span>
          </div>
        </button>
      </div>

      <div className="hrms-card">
        <div className="card-head">
          <h3>Active Tickets ({filtered.length})</h3>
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
                </td>
                {isApprover && (
                  <td>
                    {req.status !== 'Resolved' ? (
                      <button
                        type="button"
                        className="btn-xs btn-approve"
                        onClick={() => onResolveRequest(req.id, 'Resolved')}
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
      text: `Hello ${persona?.name || 'there'}! I am Trusent's Agentic HR Assistant. Ask me about your leave balance, view-only payslip security, New/Old tax regime, or tell me to create an HR/Laptop ticket or open Leave Apply directly.`,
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
      reply = `Your live DB leave balances are — ${summary}. Need to apply or inspect carry-forward rules?`;
      actionLabel = 'Open Leave Tracker';
      actionType = 'nav-leaves';
    } else if (lower.includes('apply') && lower.includes('leave')) {
      reply = 'I can launch the Leave Application form showing your L1 Manager -> L2 HR Admin approver chain.';
      actionLabel = 'Launch Apply Leave Form';
      actionType = 'open-leave-modal';
    } else if (lower.includes('laptop') || lower.includes('grievance') || lower.includes('id card') || lower.includes('ticket')) {
      const category = lower.includes('grievance')
        ? 'Grievance'
        : lower.includes('id card')
        ? 'ID Card Replacement'
        : 'Laptop / IT Asset';
      onRaiseTicketFromBot?.({
        category,
        subject: `Chatbot Auto-Ticket: ${q.slice(0, 60)}`,
        details: `Created automatically via Agentic Helpdesk Chatbot by ${persona?.name || 'Employee'}`,
        priority: lower.includes('urgent') || lower.includes('grievance') ? 'High' : 'Normal',
      });
      reply = `Done! I executed an agentic workflow and logged a live "${category}" ticket directly into the HR/Ops database queue.`;
      actionLabel = 'View My HR Tickets';
      actionType = 'nav-requests';
    } else if (lower.includes('download') || lower.includes('payslip') || lower.includes('screenshot')) {
      reply =
        'Security Rule: Web portal documents, payslips, and policies are strictly View-Only with screenshot/print deterrence. Authorized offline PDF downloads are unlocked only inside the Trusent Mobile App after scanning your Digital ID QR.';
      actionLabel = 'Open Digital ID QR Verification';
      actionType = 'nav-digital-id';
    } else if (lower.includes('offboard') || lower.includes('resign')) {
      reply =
        'Offboarding requires 4 sequential approval levels: L1 Reporting Manager -> L2 Operations Admin (Assets) -> L3 HR Admin (Exit/Encashment) -> L4 Super Admin / Finance.';
      actionLabel = 'Open Offboarding Workflow';
      actionType = 'nav-offboarding';
    } else {
      reply = `Attendance Regularization is currently ${
        attendanceConfig?.regularizationEnabled ? 'ENABLED' : 'DISABLED'
      }. I can also check leave balances, open New/Old Tax Calculator, or auto-create a Laptop / Grievance ticket for you.`;
      actionLabel = 'Open Unified Payroll Suite';
      actionType = 'nav-payroll';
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
    else if (actionType === 'nav-payroll') onNavigate?.('payroll');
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
          <h2>Help Desk — Agentic AI Chatbot &amp; Knowledge Base FAQs</h2>
          <p>Autonomous HR assistant capable of live lookups &amp; creating tickets, plus searchable policy FAQs.</p>
        </div>
        <div className="subtab-bar">
          <button type="button" className={tab === 'chatbot' ? 'subtab-btn active' : 'subtab-btn'} onClick={() => setTab('chatbot')}>
            <Bot size={14} /> Agentic Chatbot
          </button>
          <button type="button" className={tab === 'faqs' ? 'subtab-btn active' : 'subtab-btn'} onClick={() => setTab('faqs')}>
            <HelpCircle size={14} /> FAQs ({HELPDESK_FAQS.length})
          </button>
        </div>
      </div>

      {tab === 'chatbot' ? (
        <div className="hrms-card chatbot-shell">
          <div className="card-head">
            <h3><Sparkles size={16} className="txt-blue" /> Trusent Agentic HR Copilot</h3>
            <div className="chatbot-quick-chips">
              <button type="button" className="btn-outline btn-xs" onClick={() => handleBotReply('Check my leave balance')}>
                Leave Balances
              </button>
              <button type="button" className="btn-outline btn-xs" onClick={() => handleBotReply('Raise laptop USB-C dock ticket')}>
                Auto-Create Laptop Ticket
              </button>
              <button type="button" className="btn-outline btn-xs" onClick={() => handleBotReply('Why is payslip download disabled?')}>
                Security &amp; Mobile Downloads
              </button>
              <button type="button" className="btn-outline btn-xs" onClick={() => handleBotReply('Offboarding approval levels?')}>
                Exit 4-Level Flow
              </button>
            </div>
          </div>

          <div className="chatbot-messages">
            {messages.map((m) => (
              <div key={m.id} className={`chat-bubble ${m.sender}`}>
                <div className="chat-bubble-sender">
                  {m.sender === 'bot' ? <Bot size={14} /> : <MessageSquareHeart size={14} />}
                  <strong>{m.sender === 'bot' ? 'Trusent AI Agent' : persona?.name || 'You'}</strong>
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

          <form className="chatbot-input-bar" onSubmit={handleSend}>
            <input
              type="text"
              placeholder='Ask a question or give a command (e.g. "Check leave balance" or "Create laptop issue ticket")...'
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
