import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Calculator,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Scale,
  ShieldCheck,
  Trash2,
  Undo2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { HolidayIcon } from '../../components/layout/BrandAssets';
import { holidayType, holidayWeekday, isPastHoliday } from '../../utils/holidays';
import DecisionNote from '../../components/common/DecisionNote';
import { getMonthLabel, getTodayYmd } from '../../utils/attendanceCalendar';
import { isAdminRole, isApproverRole } from '../../data/roles';
import { leaveSafely } from '../../utils/unsavedChanges';

export default function LeaveTrackerPage({
  activeSub = '',
  personaKey = 'employee',
  employees = [],
  leaveBalances = [],
  leaveRules = [],
  leaveApprovalStages = [],
  onSaveLeaveApprovalStages,
  onCreateLeaveRule,
  onUpdateLeaveRule,
  onDeleteLeaveRule,
  onRunAutoLapse,
  holidays = [],
  onAddHoliday,
  onDeleteHoliday,
  leaveRequests = [],
  onOpenApplyLeave,
  onApplyProxyLeave,
  onUpdateLeaveStatus,
  onDeleteLeaveRequest,
  currentEmployeeId = '',
  onWithdrawLeave,
}) {
  const [withdrawingId, setWithdrawingId] = useState('');
  const isAdmin = isAdminRole(personaKey);
  const isApprover = isApproverRole(personaKey) && Boolean(onUpdateLeaveStatus);

  // Admin defaults to 'all' (everything—balances, rules editor, approvals, holidays—shown logically on one Admin page)
  const [tab, setTab] = useState(
    activeSub === 'holidays' ? 'holidays' : isAdmin ? 'all' : 'overview'
  );

  const [selectedRuleId, setSelectedRuleId] = useState(leaveRules[0]?.id || '');
  const [editRuleDraft, setEditRuleDraft] = useState(leaveRules[0] || null);

  // Admin Leave Approval Stage Add/Delete (Admin Only)
  const [newStageRole, setNewStageRole] = useState('Department Head');
  const [newStageNote, setNewStageNote] = useState('Required for Earned Leave or >3 days');

  // Joining Date Pro-Rata Calculator (Jan 1st vs Mid-Year)
  const [calcDoj, setCalcDoj] = useState(getTodayYmd);
  const [calcCategoryId, setCalcCategoryId] = useState(leaveRules[0]?.id || '');

  // Auto-Lapse accumulation test input
  const [sampleAccumInput, setSampleAccumInput] = useState(34);

  // Admin Add New Category Rule Form
  const [showAddRule, setShowAddRule] = useState(false);
  const [newRule, setNewRule] = useState({
    code: '',
    leaveType: '',
    accrualFrequency: 'Monthly',
    annualQuota: 18,
    accrualBasis: 'Joined Jan 1st: full credit | Mid-year: pro-rata from DOJ',
    sickLeaveRule: 'Upfront Jan 1st / pro-rata mid-year; med certificate >= 3 days',
    maxAccumulation: 30,
    autoLapse: true,
    carryForwardLimit: 15,
    encashmentLimit: 15,
    labourCategory: 'Worker',
    employmentType: 'Contract / Worker',
    hierarchyTier: 'Operations & Plant Staff',
    govtClause: 'State Government',
    stateName: 'Haryana',
  });

  // Holiday Calendar Filter & Admin Add Form (Integrated on Same Admin Page)
  const [holTypeTab, setHolTypeTab] = useState('All'); // 'All' shows all fixed+optional across all cities when selected
  const [holCityFilter, setHolCityFilter] = useState('All Cities');
  const [holMonth, setHolMonth] = useState('All');
  const [showAddHol, setShowAddHol] = useState(false);
  const [newHol, setNewHol] = useState({
    name: '',
    date: '',
    city: 'Gurugram',
    type: 'Fixed',
    govtClause: 'Central Government',
    icon: 'national',
  });

  // Admin Proxy Leave State
  const [proxyForm, setProxyForm] = useState({
    employeeId: employees[0]?.id || '',
    type: 'Casual Leave',
    from: getTodayYmd(),
    to: getTodayYmd(),
    days: 1,
    reason: '',
  });

  useEffect(() => {
    if (activeSub === 'holidays') setTab('holidays');
    else if (isAdmin && tab === 'overview') setTab('all');
  }, [activeSub, isAdmin]);

  useEffect(() => {
    if (!selectedRuleId && leaveRules[0]) setSelectedRuleId(leaveRules[0].id);
    if (!calcCategoryId && leaveRules[0]) setCalcCategoryId(leaveRules[0].id);
  }, [leaveRules, selectedRuleId, calcCategoryId]);

  const activeRule = leaveRules.find((r) => r.id === selectedRuleId) || leaveRules[0];

  useEffect(() => {
    if (activeRule) setEditRuleDraft({ ...activeRule });
  }, [selectedRuleId, activeRule?.id]);

  const calcRule = leaveRules.find((r) => r.id === calcCategoryId) || leaveRules[0];

  const getCycleCreditLabel = (rule) => {
    if (!rule) return '—';
    const q = Number(rule.annualQuota || 0);
    if (rule.accrualFrequency === 'Monthly') return `${(q / 12).toFixed(2)} days / month`;
    if (rule.accrualFrequency === 'Half Yearly') return `${(q / 2).toFixed(1)} days / 6 months`;
    if (rule.accrualFrequency === 'Quarterly') return `${(q / 4).toFixed(2)} days / quarter`;
    return `${q} days / year upfront`;
  };

  // Jan 1st vs Mid-Year Joiner Pro-Rata Calculator
  const computeProRata = () => {
    if (!calcRule) return { jan1Days: 0, midYearDays: 0, monthsLeft: 12, note: '' };
    const quota = Number(calcRule.annualQuota || 0);
    const dt = new Date(calcDoj);
    const monthIndex = Number.isNaN(dt.getMonth()) ? 0 : dt.getMonth();
    const dayOfMonth = Number.isNaN(dt.getDate()) ? 1 : dt.getDate();
    const monthsLeft = 12 - monthIndex;

    if (calcRule.accrualFrequency === 'Half Yearly') {
      const halfCredit = quota / 2;
      const eligible = monthIndex < 6 ? quota : halfCredit;
      return {
        jan1Days: quota,
        midYearDays: eligible,
        monthsLeft,
        note: `Half-Yearly batch (${halfCredit}d H1 + ${halfCredit}d H2). Joining in H${monthIndex < 6 ? '1' : '2'} grants ${eligible} days.`,
      };
    }

    // Monthly / Yearly pro-rata using 15th cutoff awareness
    const adjustedMonths = dayOfMonth > 15 ? Math.max(0.5, monthsLeft - 0.5) : monthsLeft;
    const proRated = Number(((quota / 12) * adjustedMonths).toFixed(1));
    return {
      jan1Days: quota,
      midYearDays: monthIndex === 0 && dayOfMonth === 1 ? quota : proRated,
      monthsLeft,
      note:
        monthIndex === 0 && dayOfMonth === 1
          ? 'Joined Jan 1st -> Full annual quota credited.'
          : `${adjustedMonths} billable month(s) remaining (${calcRule.accrualFrequency} accrual · ${calcRule.accrualBasis}).`,
    };
  };
  const proRataResult = computeProRata();

  // Holiday filtering: Clicking 'All' resets city to All Cities and displays ALL holidays
  const handleSelectAllHolidays = () => {
    setHolTypeTab('All');
    setHolCityFilter('All Cities');
    setHolMonth('All');
  };
  const holidayMonths = [...new Set(holidays.map((h) => h.date.slice(3)))].sort((a, b) => Date.parse(`1 ${a}`) - Date.parse(`1 ${b}`));

  const filteredHolidays = holidays.filter((h) => {
    const matchType = holTypeTab === 'All' || h.type === holTypeTab;
    const matchCity =
      holCityFilter === 'All Cities' || h.city === holCityFilter || h.city === 'All Cities';
    const matchMonth = holMonth === 'All' || h.date.slice(3) === holMonth;
    return matchType && matchCity && matchMonth;
  });

  const handleSaveEditedRule = (e) => {
    e.preventDefault();
    if (!editRuleDraft) return;
    onUpdateLeaveRule?.(editRuleDraft.id, editRuleDraft);
  };

  const handleRuleCreate = (e) => {
    e.preventDefault();
    if (!newRule.leaveType.trim()) return;
    onCreateLeaveRule?.(newRule);
    setShowAddRule(false);
  };

  const handleHolidayCreate = (e) => {
    e.preventDefault();
    if (!newHol.name.trim()) return;
    const [year, month, day] = newHol.date.split('-');
    const { full, short } = getMonthLabel(Number(year), Number(month) - 1);
    onAddHoliday?.({ ...newHol, date: `${day} ${short}`, month: full.split(' ')[0] });
    setNewHol({ ...newHol, name: '', date: '' });
    setShowAddHol(false);
  };

  const handleAddApprovalStage = (e) => {
    e.preventDefault();
    if (!newStageRole.trim()) return;
    const nextStages = [
      ...leaveApprovalStages,
      {
        id: `stg-${Date.now()}`,
        level: leaveApprovalStages.length + 1,
        role: newStageRole.trim(),
        rule: newStageNote.trim() || 'Mandatory Admin-configured stage',
      },
    ];
    onSaveLeaveApprovalStages?.(nextStages);
  };

  const handleDeleteApprovalStage = (stageId) => {
    const remaining = leaveApprovalStages
      .filter((s) => s.id !== stageId)
      .map((s, idx) => ({ ...s, level: idx + 1 }));
    onSaveLeaveApprovalStages?.(remaining);
  };

  const handleProxySubmit = (e) => {
    e.preventDefault();
    onApplyProxyLeave?.(proxyForm);
  };

  const showBalancesAndApprovals = tab === 'all' || tab === 'overview';
  const showRulesAndLabour = tab === 'all' || tab === 'rules';
  const showHolidays = tab === 'all' || tab === 'holidays';
  const showProxy = Boolean(onApplyProxyLeave) && (tab === 'all' || tab === 'proxy');

  const excessSimulation = Math.max(
    0,
    Number(sampleAccumInput || 0) - Number(editRuleDraft?.maxAccumulation || 30)
  );

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>{isAdmin ? 'Admin Leave Governance, Policy Engine & Holiday Calendar' : 'Leave Tracker & Location Holidays'}</h2>
          <p>
            Casual, Paternity / Special, Sick &amp; Other Leave Credits, Carry Forward, Taken &amp; Left Balances, Jan 1st / Mid-Year Pro-Rata, Auto-Lapse, Central/State Clauses &amp; Holidays.
          </p>
        </div>
        <div className="module-actions-row">
          <div className="subtab-bar">
            {isAdmin && (
              <button
                type="button"
                className={tab === 'all' ? 'subtab-btn active' : 'subtab-btn'}
                onClick={() => setTab('all')}
              >
                All Admin Leave &amp; Holidays
              </button>
            )}
            <button
              type="button"
              className={tab === 'overview' ? 'subtab-btn active' : 'subtab-btn'}
              onClick={() => setTab('overview')}
            >
              Taken, Left &amp; Approvals
            </button>
            <button
              type="button"
              className={tab === 'rules' ? 'subtab-btn active' : 'subtab-btn'}
              onClick={() => setTab('rules')}
            >
              Accrual &amp; Labour Rules
            </button>
            <button
              type="button"
              className={tab === 'holidays' ? 'subtab-btn active' : 'subtab-btn'}
              onClick={() => setTab('holidays')}
            >
              Holiday Calendar ({holidays.length})
            </button>
            {isAdmin && onApplyProxyLeave && (
              <button
                type="button"
                className={tab === 'proxy' ? 'subtab-btn active' : 'subtab-btn'}
                onClick={() => setTab('proxy')}
              >
                Proxy Leave
              </button>
            )}
          </div>
          <button type="button" className="btn-primary" onClick={onOpenApplyLeave}>
            <CalendarPlus size={15} /> {isAdmin ? '+ Add Leave Approval Request' : 'Apply Leave'}
          </button>
        </div>
      </div>

      {/* SECTION 1: COMPLETE LEAVE LEDGER (CREDITED, CARRY FORWARDED, TAKEN, LEFT, AUTO-LAPSE) */}
      {showBalancesAndApprovals && (
        <div className="leave-rules-stack">
          <div className="leave-cards-grid">
            {leaveBalances.map((lv) => {
              const left = Math.max(0, Number(lv.total) + Number(lv.carryForward || 0) - Number(lv.used));
              const matchedRule = leaveRules.find(
                (r) =>
                  r.code === lv.code ||
                  lv.type.toLowerCase().includes(r.leaveType.toLowerCase())
              );
              return (
                <div key={lv.id} className="hrms-card leave-stat-card">
                  <div className="leave-stat-top">
                    <span className="leave-code">{lv.code}</span>
                    <span className="pill-green-soft">{left.toFixed(1)}d Left</span>
                  </div>
                  <h4>{lv.type}</h4>
                  <div className="leave-stat-breakdown">
                    <span>Credited: <b>{lv.total}d</b></span>
                    <span>Carry Fwd: <b>{lv.carryForward || 0}d</b></span>
                    <span>Taken: <b>{lv.used}d</b></span>
                    <span>Left: <b className="txt-green">{left.toFixed(1)}d</b></span>
                    <span>Max Cap: <b>{matchedRule?.maxAccumulation || 30}d</b></span>
                    <span>Auto-Lapsed: <b className="txt-red">{lv.lapsed || 0}d</b></span>
                  </div>
                  <div className="leave-progress">
                    <div
                      className="leave-progress-bar"
                      style={{
                        width: `${Math.min(100, (Number(lv.used) / Math.max(1, Number(lv.total) + Number(lv.carryForward || 0))) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* ADMIN-ONLY ADD/DELETE LEAVE APPROVAL STAGES + LEAVE REQUESTS TABLE */}
          <div className="hrms-card">
            <div className="card-head">
              <h3>Leave Requests &amp; Approvals {isAdmin ? '(Admin Add / Delete Enabled)' : ''}</h3>
              {isAdmin && (
                <button type="button" className="btn-primary btn-xs-pad" onClick={onOpenApplyLeave}>
                  <Plus size={13} /> Add Leave Request
                </button>
              )}
            </div>

            {isAdmin && (
              <div className="approval-stages-admin-box">
                <div className="onb-section-head">
                  <strong>
                    <ShieldCheck size={14} className="txt-blue" /> Admin-Only Leave Approval Stages ({leaveApprovalStages.length} Levels)
                  </strong>
                  <form className="action-btn-group" onSubmit={handleAddApprovalStage}>
                    <input
                      type="text"
                      value={newStageRole}
                      onChange={(e) => setNewStageRole(e.target.value)}
                      placeholder="Stage role (e.g. VP Engineering)"
                      className="city-select"
                    />
                    <input
                      type="text"
                      value={newStageNote}
                      onChange={(e) => setNewStageNote(e.target.value)}
                      placeholder="Approval condition"
                      className="city-select"
                    />
                    <button type="submit" className="btn-primary btn-xs-pad">
                      <Plus size={12} /> Add Approval Stage
                    </button>
                  </form>
                </div>
                <div className="approval-stages-chips">
                  {leaveApprovalStages.map((stg) => (
                    <div key={stg.id} className="approval-stage-chip">
                      <span>
                        <b>L{stg.level}: {stg.role}</b> · {stg.rule}
                      </span>
                      <button
                        type="button"
                        className="btn-outline btn-xs btn-danger-ghost"
                        onClick={() => handleDeleteApprovalStage(stg.id)}
                        title="Delete Approval Stage (Admin Only)"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="table-scroll-wrap">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Employee</th>
                    <th>Leave Category</th>
                    <th>Dates</th>
                    <th>Days</th>
                    <th>Who Will Approve</th>
                    <th>Reason</th>
                    <th>Status</th>
                    {(isApprover || isAdmin) && <th>Admin / Manager Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {leaveRequests.map((req) => (
                    <tr key={req.id}>
                      <td>
                        <strong>{req.id}</strong>
                        {req.isProxy && <span className="pill-purple" style={{ marginLeft: 6 }}>Proxy</span>}
                      </td>
                      <td>{req.employee}</td>
                      <td>{req.type}</td>
                      <td>{req.from} &rarr; {req.to}</td>
                      <td>{req.days}</td>
                      <td><span className="muted-xs">{req.approverChain || 'L1 Manager → L2 HR Admin'}</span></td>
                      <td>{req.reason}</td>
                      <td>
                        <span
                          className={
                            String(req.status).includes('Approved')
                              ? 'pill-green'
                              : req.status === 'Rejected'
                              ? 'pill-red'
                              : req.status === 'Withdrawn'
                              ? 'pill-slate'
                              : 'pill-amber'
                          }
                        >
                          {req.status}
                        </span>
                        <DecisionNote item={req} />
                        {req.status === 'Pending' && req.employeeId === currentEmployeeId && (
                          <div className="action-btn-group leave-withdraw">
                            {withdrawingId === req.id ? (
                              <>
                                <button
                                  type="button"
                                  className="btn-xs btn-reject"
                                  onClick={() => {
                                    setWithdrawingId('');
                                    onWithdrawLeave?.(req.id);
                                  }}
                                >
                                  Yes, withdraw
                                </button>
                                <button type="button" className="btn-outline btn-xs" onClick={() => setWithdrawingId('')}>
                                  Keep it
                                </button>
                              </>
                            ) : (
                              <button type="button" className="btn-outline btn-xs" onClick={() => setWithdrawingId(req.id)}>
                                <Undo2 size={12} /> Withdraw
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      {(isApprover || isAdmin) && (
                        <td>
                          <div className="action-btn-group">
                            {isApprover && req.status === 'Pending' && req.employeeId !== currentEmployeeId && (
                              <>
                                <button
                                  type="button"
                                  className="btn-xs btn-approve"
                                  onClick={() => onUpdateLeaveStatus(req.id, 'Approved')}
                                >
                                  <CheckCircle2 size={13} /> Accept
                                </button>
                                <button
                                  type="button"
                                  className="btn-xs btn-reject"
                                  onClick={() => onUpdateLeaveStatus(req.id, 'Rejected')}
                                >
                                  <XCircle size={13} /> Reject
                                </button>
                              </>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                className="btn-outline btn-xs btn-danger-ghost"
                                onClick={() => onDeleteLeaveRequest?.(req.id)}
                                title="Delete leave request (Admin Only)"
                              >
                                <Trash2 size={12} /> Delete
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: ADMIN LEAVE RULE & ACCRUAL ENGINE (DROPDOWN, CREDIT, CARRY FORWARD, FREQUENCY, JOINING BASIS, SICK LEAVE, AUTO-LAPSE, GOVT CLAUSE) */}
      {showRulesAndLabour && (
        <div className="leave-rules-stack">
          <div className="hrms-card">
            <div className="card-head">
              <h3>
                <Scale size={16} className="txt-blue" /> Admin Leave Category Rules, Accrual &amp; Auto-Lapse Engine
              </h3>
              <div className="card-head-actions">
                <select
                  aria-label="Select leave category from dropdown"
                  value={selectedRuleId}
                  onChange={({ target }) => {
                    const { value } = target;
                    leaveSafely(() => setSelectedRuleId(value));
                  }}
                  className="city-select"
                >
                  {leaveRules.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.leaveType} ({r.code}) — {r.labourCategory}
                    </option>
                  ))}
                </select>
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      className="btn-primary btn-xs-pad"
                      onClick={() => setShowAddRule((v) => !v)}
                    >
                      <Plus size={13} /> Add Category Rule
                    </button>
                    {activeRule && (
                      <button
                        type="button"
                        className="btn-outline btn-xs btn-danger-ghost"
                        onClick={() => onDeleteLeaveRule?.(activeRule.id)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {showAddRule && isAdmin && (
              <form className="inline-admin-form" onSubmit={handleRuleCreate}>
                <div className="form-3col">
                  <label>
                    Leave Category Name
                    <input
                      type="text"
                      value={newRule.leaveType}
                      onChange={(e) => setNewRule({ ...newRule, leaveType: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Code
                    <input
                      type="text"
                      value={newRule.code}
                      onChange={(e) => setNewRule({ ...newRule, code: e.target.value })}
                    />
                  </label>
                  <label>
                    Accrual Frequency
                    <select
                      value={newRule.accrualFrequency}
                      onChange={(e) => setNewRule({ ...newRule, accrualFrequency: e.target.value })}
                    >
                      <option value="Monthly">Monthly</option>
                      <option value="Half Yearly">Half Yearly</option>
                      <option value="Yearly">Yearly</option>
                      <option value="Quarterly">Quarterly</option>
                    </select>
                  </label>
                  <label>
                    Count of Leaves (Annual Quota)
                    <input
                      type="number"
                      value={newRule.annualQuota}
                      onChange={(e) => setNewRule({ ...newRule, annualQuota: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Carry Forward Limit (Days)
                    <input
                      type="number"
                      value={newRule.carryForwardLimit}
                      onChange={(e) => setNewRule({ ...newRule, carryForwardLimit: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Max Accumulation Before Auto-Lapse
                    <input
                      type="number"
                      value={newRule.maxAccumulation}
                      onChange={(e) => setNewRule({ ...newRule, maxAccumulation: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Joining Date Credit Basis
                    <input
                      type="text"
                      value={newRule.accrualBasis}
                      onChange={(e) => setNewRule({ ...newRule, accrualBasis: e.target.value })}
                    />
                  </label>
                  <label>
                    Government Clause (State vs Central)
                    <select
                      value={newRule.govtClause}
                      onChange={(e) => setNewRule({ ...newRule, govtClause: e.target.value })}
                    >
                      <option value="State Government">State Government</option>
                      <option value="Central Government">Central Government</option>
                    </select>
                  </label>
                  <label>
                    State / Central Act Reference
                    <input
                      type="text"
                      value={newRule.stateName}
                      onChange={(e) => setNewRule({ ...newRule, stateName: e.target.value })}
                    />
                  </label>
                </div>
                <div className="inline-form-actions">
                  <button type="button" className="btn-outline btn-xs" onClick={() => setShowAddRule(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary btn-xs-pad">
                    Save New Category Rule
                  </button>
                </div>
              </form>
            )}

            {/* Admin Interactive Live Editor for Selected Leave Category */}
            {editRuleDraft && isAdmin ? (
              <form className="inline-admin-form" onSubmit={handleSaveEditedRule}>
                <div className="form-3col">
                  <label>
                    Accrual Frequency (Monthly / Half Yearly / Yearly)
                    <select
                      value={editRuleDraft.accrualFrequency}
                      onChange={(e) => setEditRuleDraft({ ...editRuleDraft, accrualFrequency: e.target.value })}
                    >
                      <option value="Monthly">Monthly ({(Number(editRuleDraft.annualQuota) / 12).toFixed(2)}d / mo)</option>
                      <option value="Half Yearly">Half Yearly ({(Number(editRuleDraft.annualQuota) / 2).toFixed(1)}d / 6mo)</option>
                      <option value="Yearly">Yearly ({editRuleDraft.annualQuota}d upfront)</option>
                      <option value="Quarterly">Quarterly ({(Number(editRuleDraft.annualQuota) / 4).toFixed(2)}d / qtr)</option>
                    </select>
                  </label>
                  <label>
                    Count of Leaves (Annual Quota)
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={editRuleDraft.annualQuota}
                      onChange={(e) => setEditRuleDraft({ ...editRuleDraft, annualQuota: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    How Carry Forward Works (Limit Days)
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={editRuleDraft.carryForwardLimit}
                      onChange={(e) => setEditRuleDraft({ ...editRuleDraft, carryForwardLimit: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Joining Credit Basis (Jan 1st vs Mid-Year)
                    <select
                      value={editRuleDraft.accrualBasis}
                      onChange={(e) => setEditRuleDraft({ ...editRuleDraft, accrualBasis: e.target.value })}
                    >
                      <option value="Pro-rata from Date of Joining">Pro-rata from Date of Joining (Mid-year proportional)</option>
                      <option value="Credited Jan 1st (pro-rata mid-year joiners)">Full Credit Jan 1st · Pro-rata Mid-Year Joiners</option>
                      <option value="<=15th earns full month; >=16th starts next month">15th Month Cut-Off Rule (Full vs Next Month)</option>
                      <option value="1 day per 20 working days (Factories Act Sec 79)">1 day per 20 working days (Factories Act Sec 79)</option>
                    </select>
                  </label>
                  <label>
                    Max Accumulation Before Auto-Lapse
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={editRuleDraft.maxAccumulation}
                      onChange={(e) => setEditRuleDraft({ ...editRuleDraft, maxAccumulation: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Auto-Lapse When Exceeding Cap
                    <select
                      value={editRuleDraft.autoLapse ? 'yes' : 'no'}
                      onChange={(e) => setEditRuleDraft({ ...editRuleDraft, autoLapse: e.target.value === 'yes' })}
                    >
                      <option value="yes">Enabled (Excess Auto-Lapses)</option>
                      <option value="no">Disabled (Unlimited Rollover)</option>
                    </select>
                  </label>
                  <label>
                    Govt Statutory Clause (State vs Central)
                    <select
                      value={editRuleDraft.govtClause}
                      onChange={(e) => setEditRuleDraft({ ...editRuleDraft, govtClause: e.target.value })}
                    >
                      <option value="State Government">State Government (Shops &amp; Establishments)</option>
                      <option value="Central Government">Central Government (Central Labour Act)</option>
                    </select>
                  </label>
                  <label>
                    State / Central Applicability
                    <select
                      value={editRuleDraft.stateName}
                      onChange={(e) => setEditRuleDraft({ ...editRuleDraft, stateName: e.target.value })}
                    >
                      <option>Haryana</option>
                      <option>Karnataka</option>
                      <option>Maharashtra</option>
                      <option>Delhi NCR</option>
                      <option>Central Labour Act</option>
                    </select>
                  </label>
                  <label>
                    Labour Clause (Employee vs Worker)
                    <select
                      value={editRuleDraft.labourCategory}
                      onChange={(e) => setEditRuleDraft({ ...editRuleDraft, labourCategory: e.target.value })}
                    >
                      <option value="Employee">Employee (White-Collar / Salaried)</option>
                      <option value="Worker">Worker (Plant / Factories Act)</option>
                    </select>
                  </label>
                </div>

                <label>
                  How Sick / Earned Leaves Are Credited &amp; Medical Certificate Clause
                  <input
                    type="text"
                    value={editRuleDraft.sickLeaveRule}
                    onChange={(e) => setEditRuleDraft({ ...editRuleDraft, sickLeaveRule: e.target.value })}
                  />
                </label>

                <div className="inline-form-actions">
                  <span className="muted-xs" style={{ marginRight: 'auto' }}>
                    Computed Credit Rate: <b>{getCycleCreditLabel(editRuleDraft)}</b> · Cap: <b>{editRuleDraft.maxAccumulation}d</b> · CF Cap: <b>{editRuleDraft.carryForwardLimit}d</b>
                  </span>
                  <button type="submit" className="btn-primary btn-xs-pad">
                    <Save size={13} /> Save {editRuleDraft.leaveType} Policy Rule
                  </button>
                </div>
              </form>
            ) : (
              activeRule && (
                <div className="rule-detail-grid">
                  <div className="rule-kv-card"><span>Accrual Frequency</span><strong>{activeRule.accrualFrequency} ({getCycleCreditLabel(activeRule)})</strong></div>
                  <div className="rule-kv-card"><span>Annual Leave Count</span><strong>{activeRule.annualQuota} Days / yr</strong></div>
                  <div className="rule-kv-card"><span>Joining Credit Basis</span><strong>{activeRule.accrualBasis}</strong></div>
                  <div className="rule-kv-card"><span>Sick Leave Policy</span><strong>{activeRule.sickLeaveRule}</strong></div>
                  <div className="rule-kv-card"><span>Carry Forward &amp; Auto-Lapse</span><strong>CF Max {activeRule.carryForwardLimit}d · Cap {activeRule.maxAccumulation}d</strong></div>
                  <div className="rule-kv-card"><span>Govt Statutory Clause</span><strong>{activeRule.govtClause} ({activeRule.stateName})</strong></div>
                </div>
              )
            )}

            {/* Max Accumulation & Auto-Lapse Runner */}
            {isAdmin && (
              <div className="autolapse-action-bar">
                <div>
                  <strong>Max Accumulation Overflow &amp; Auto-Lapse Engine (Cap: {editRuleDraft?.maxAccumulation || 30} Days)</strong>
                  <div className="muted-xs" style={{ marginTop: 4 }}>
                    Sample Accumulation Test ({sampleAccumInput}d total):{' '}
                    {excessSimulation > 0 ? (
                      <b className="txt-red">{excessSimulation}d exceeds cap and will AUTO-LAPSE (retaining {editRuleDraft?.maxAccumulation || 30}d).</b>
                    ) : (
                      <b className="txt-green">Within limit (0d lapsed).</b>
                    )}
                  </div>
                </div>
                <div className="action-btn-group">
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={sampleAccumInput}
                    onChange={(e) => setSampleAccumInput(Number(e.target.value))}
                    className="city-select"
                    style={{ width: 82 }}
                    title="Test balance days"
                  />
                  <button
                    type="button"
                    className="btn-primary btn-xs-pad"
                    onClick={() => {
                      const targetBal =
                        leaveBalances.find(
                          (b) =>
                            b.code === editRuleDraft?.code ||
                            editRuleDraft?.leaveType?.toLowerCase().includes(b.type.toLowerCase())
                        ) || leaveBalances[0];
                      if (targetBal) onRunAutoLapse?.(targetBal.id, editRuleDraft?.maxAccumulation || 30);
                    }}
                  >
                    <RefreshCw size={13} /> Execute {editRuleDraft?.code || leaveBalances[0]?.code || ''} Auto-Lapse Now
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Joining Date Pro-Rata Simulator (January 1st vs Mid-Year Joiner) */}
          <div className="hrms-card">
            <div className="card-head">
              <h3>
                <Calculator size={16} className="txt-blue" /> Joining Date Accrual Calculator — January 1st vs Mid-Year Joiners
              </h3>
            </div>
            <div className="prorata-calc-row">
              <label>
                Select Leave Category
                <select value={calcCategoryId} onChange={(e) => setCalcCategoryId(e.target.value)}>
                  {leaveRules.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.leaveType} ({r.accrualFrequency} · {r.annualQuota}d/yr)
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Employee Date of Joining (DOJ)
                <input type="date" value={calcDoj} onChange={(e) => setCalcDoj(e.target.value)} />
              </label>
              <div className="prorata-result-box">
                <span>
                  Jan 1st Joiner: <b>{proRataResult.jan1Days}d</b> · Selected DOJ ({calcDoj}):
                </span>
                <strong>{proRataResult.midYearDays} Days Accrued</strong>
                <small>{proRataResult.note}</small>
              </div>
            </div>
          </div>

          {/* Labour Clause Bifurcation */}
          <div className="hrms-card">
            <div className="card-head">
              <h3>
                <Briefcase size={16} className="txt-blue" /> Labour Clause — Employee vs Worker, Govt Clause &amp; Encashment
              </h3>
            </div>
            <div className="table-scroll-wrap">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Labour Bifurcation</th>
                    <th>Employment Type</th>
                    <th>Hierarchy Tier</th>
                    <th>Leave Category</th>
                    <th>Count / Frequency</th>
                    <th>Max Accumulation</th>
                    <th>Encashment Limit</th>
                    <th>Govt Clause</th>
                  </tr>
                </thead>
                <tbody>
                  {leaveRules.map((rule) => (
                    <tr key={rule.id}>
                      <td>
                        <span className={rule.labourCategory === 'Worker' ? 'pill-amber' : 'pill-blue-soft'}>
                          {rule.labourCategory}
                        </span>
                      </td>
                      <td>{rule.employmentType}</td>
                      <td>{rule.hierarchyTier}</td>
                      <td><strong>{rule.leaveType}</strong></td>
                      <td>{rule.annualQuota}d ({rule.accrualFrequency})</td>
                      <td>{rule.maxAccumulation}d</td>
                      <td>{rule.encashmentLimit}d</td>
                      <td>{rule.govtClause} · {rule.stateName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: INTEGRATED HOLIDAY CALENDAR ON SAME ADMIN PAGE (LEGEND COLOR + OPTIONAL + LOCATION + ALL SHOWS ALL) */}
      {showHolidays && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <CalendarDays size={16} className="txt-green" /> Location-Wise Holiday Calendar (Integrated Admin View)
            </h3>
            <div className="card-head-actions">
              <span className="legend-dot-pill fixed">Fixed Holiday (Green)</span>
              <span className="legend-dot-pill optional">Optional Holiday (Amber)</span>
              <span className="legend-dot-pill blue">Professional Day, office open (Blue)</span>
              {isAdmin && (
                <button type="button" className="btn-primary btn-xs-pad" onClick={() => setShowAddHol((v) => !v)}>
                  <Plus size={13} /> Add Holiday
                </button>
              )}
            </div>
          </div>

          <div className="holiday-filter-bar">
            <div className="filter-chips">
              <button
                type="button"
                className={holTypeTab === 'All' ? 'chip active' : 'chip'}
                onClick={handleSelectAllHolidays}
              >
                All ({holidays.length})
              </button>
              <button
                type="button"
                className={holTypeTab === 'Fixed' ? 'chip active' : 'chip'}
                onClick={() => setHolTypeTab('Fixed')}
              >
                Fixed ({holidays.filter((h) => h.type === 'Fixed').length})
              </button>
              <button
                type="button"
                className={holTypeTab === 'Optional' ? 'chip active' : 'chip'}
                onClick={() => setHolTypeTab('Optional')}
              >
                Optional ({holidays.filter((h) => h.type === 'Optional').length})
              </button>
              <button
                type="button"
                className={holTypeTab === 'Professional' ? 'chip active' : 'chip'}
                onClick={() => setHolTypeTab('Professional')}
              >
                Professional days ({holidays.filter((h) => h.type === 'Professional').length})
              </button>
            </div>
            <label className="hol-city-label">
              <MapPin size={14} /> Location City:
              <select value={holCityFilter} onChange={(e) => setHolCityFilter(e.target.value)}>
                <option value="All Cities">All Cities</option>
                <option value="Gurugram">Gurugram (Haryana)</option>
                <option value="Bengaluru">Bengaluru (Karnataka)</option>
                <option value="Mumbai">Mumbai (Maharashtra)</option>
              </select>
            </label>
            <label className="hol-city-label">
              <CalendarDays size={14} /> Month:
              <select value={holMonth} onChange={(e) => setHolMonth(e.target.value)}>
                <option value="All">All months</option>
                {holidayMonths.map((month) => <option key={month}>{month}</option>)}
              </select>
            </label>
          </div>

          {showAddHol && isAdmin && (
            <form className="inline-admin-form" onSubmit={handleHolidayCreate}>
              <div className="form-3col">
                <label>
                  Holiday Name
                  <input
                    type="text"
                    placeholder="e.g., Independence Day"
                    value={newHol.name}
                    onChange={(e) => setNewHol({ ...newHol, name: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Date
                  <input
                    type="date"
                    value={newHol.date}
                    onChange={(e) => setNewHol({ ...newHol, date: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Location / City
                  <select value={newHol.city} onChange={(e) => setNewHol({ ...newHol, city: e.target.value })}>
                    <option value="All Cities">All Cities</option>
                    <option value="Gurugram">Gurugram</option>
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Mumbai">Mumbai</option>
                  </select>
                </label>
                <label>
                  Holiday Type (Fixed vs Optional)
                  <select value={newHol.type} onChange={(e) => setNewHol({ ...newHol, type: e.target.value })}>
                    <option value="Fixed">Fixed Mandatory Holiday</option>
                    <option value="Optional">Optional Holiday</option>
                    <option value="Professional">Professional Day (office open)</option>
                  </select>
                </label>
                <label>
                  Govt Clause (State vs Central)
                  <select value={newHol.govtClause} onChange={(e) => setNewHol({ ...newHol, govtClause: e.target.value })}>
                    <option>Central Government</option>
                    <option>Haryana State Act</option>
                    <option>Karnataka State Act</option>
                    <option>Maharashtra State Act</option>
                  </select>
                </label>
              </div>
              <div className="inline-form-actions">
                <button type="button" className="btn-outline btn-xs" onClick={() => setShowAddHol(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary btn-xs-pad">
                  Publish Holiday
                </button>
              </div>
            </form>
          )}

          <p className="muted-sm">Eid, Muharram and Milad dates depend on the moon and may move by a day.</p>
          {filteredHolidays.length === 0 && <p className="muted-sm">No holidays match these filters.</p>}
          <div className="holiday-cards-grid">
            {filteredHolidays.map((h) => (
              <div key={h.id} className={`holiday-full-card hrms-card ${holidayType(h).card} ${isPastHoliday(h) ? 'hol-past' : ''}`}>
                <HolidayIcon type={h.icon} size={26} />
                <div className="holiday-full-info">
                  <div className="holiday-full-date">{h.date} · {holidayWeekday(h)}</div>
                  <h4>{h.name}</h4>
                  <div className="holiday-full-badges">
                    <span className={holidayType(h).pill}>{holidayType(h).label}</span>
                    <span className="pill-blue-soft">{h.city}</span>
                  </div>
                  <small className="muted-xs">{h.govtClause}</small>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    className="btn-outline btn-xs btn-danger-ghost"
                    onClick={() => onDeleteHoliday?.(h.id)}
                    title="Delete holiday"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 4: ADMIN PROXY LEAVE BY REPORTEE */}
      {showProxy && isAdmin && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <UserPlus size={16} className="txt-blue" /> Admin Proxy Leave (Year-End Unused Leaves by Reportee)
            </h3>
            <span className="pill-purple">Admin Governance</span>
          </div>
          <form className="modal-form" onSubmit={handleProxySubmit}>
            <div className="form-3col">
              <label>
                Select Reportee Name
                <select
                  value={proxyForm.employeeId}
                  onChange={(e) => setProxyForm({ ...proxyForm, employeeId: e.target.value })}
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.id} · {emp.city || emp.location})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Leave Category
                <select
                  value={proxyForm.type}
                  onChange={(e) => setProxyForm({ ...proxyForm, type: e.target.value })}
                >
                  {[
                    ...new Set([
                      ...leaveBalances.map((lv) => lv.type),
                      'Casual Leave',
                      'Paternity / Special Leave',
                      'Sick Leave',
                      'Other',
                    ]),
                  ].map((leaveTypeName) => (
                    <option key={leaveTypeName} value={leaveTypeName}>
                      {leaveTypeName}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Days to Adjust
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={proxyForm.days}
                  onChange={(e) => setProxyForm({ ...proxyForm, days: Number(e.target.value) })}
                />
              </label>
            </div>
            <div className="form-2col">
              <label>
                From Date
                <input type="date" value={proxyForm.from} onChange={(e) => setProxyForm({ ...proxyForm, from: e.target.value })} required />
              </label>
              <label>
                To Date
                <input type="date" value={proxyForm.to} onChange={(e) => setProxyForm({ ...proxyForm, to: e.target.value })} required />
              </label>
            </div>
            <label>
              Admin Justification / Audit Note
              <textarea rows={2} placeholder="Why this leave is added for the person" value={proxyForm.reason} onChange={(e) => setProxyForm({ ...proxyForm, reason: e.target.value })} required />
            </label>
            <div>
              <button type="submit" className="btn-primary">
                <ShieldCheck size={15} /> Log Approved Proxy Leave for {employees.find((emp) => emp.id === proxyForm.employeeId)?.name}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
