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
  Scale,
  ShieldCheck,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { isAdminRole, isApproverRole } from '../../data/demoAccounts';
import { HolidayIcon } from '../../components/layout/BrandAssets';

export default function LeaveTrackerPage({
  activeSub = '',
  personaKey = 'employee',
  employees = [],
  leaveBalances = [],
  leaveRules = [],
  onCreateLeaveRule,
  onDeleteLeaveRule,
  onRunAutoLapse,
  holidays = [],
  onAddHoliday,
  onDeleteHoliday,
  leaveRequests = [],
  onOpenApplyLeave,
  onApplyProxyLeave,
  onUpdateLeaveStatus,
}) {
  const isAdmin = isAdminRole(personaKey);
  const isApprover = isApproverRole(personaKey);

  const [tab, setTab] = useState(activeSub === 'holidays' ? 'holidays' : 'overview');
  const [selectedRuleId, setSelectedRuleId] = useState(leaveRules[0]?.id || '');

  // Joining Date Pro-Rata Calculator
  const [calcDoj, setCalcDoj] = useState('2026-07-15');
  const [calcCategoryId, setCalcCategoryId] = useState(leaveRules[0]?.id || '');

  // Admin New Rule Form
  const [showAddRule, setShowAddRule] = useState(false);
  const [newRule, setNewRule] = useState({
    code: 'PL-W',
    leaveType: 'Privilege Leave (Operations)',
    accrualFrequency: 'Monthly',
    annualQuota: 18,
    accrualBasis: 'Pro-rata from Date of Joining',
    sickLeaveRule: 'Medical proof after 2 days',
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

  // Holiday Filters & Admin Add Holiday Form
  const [holTypeTab, setHolTypeTab] = useState('All'); // 'All' | 'Fixed' | 'Optional'
  const [holCityFilter, setHolCityFilter] = useState('All Cities');
  const [showAddHol, setShowAddHol] = useState(false);
  const [newHol, setNewHol] = useState({
    name: '',
    date: '15 Aug 2027',
    month: 'August',
    city: 'All Cities',
    type: 'Fixed',
    govtClause: 'Central Government',
    icon: 'national',
  });

  // Admin Proxy Leave State
  const [proxyForm, setProxyForm] = useState({
    reporteeName: employees[1]?.name || 'Siddharth Roy',
    type: 'Earned Leave',
    from: '2026-12-28',
    to: '2026-12-30',
    days: 3,
    reason: 'Year-end unused leave proxy regularization by Admin to avoid auto-lapse',
  });

  useEffect(() => {
    if (activeSub === 'holidays') setTab('holidays');
  }, [activeSub]);

  useEffect(() => {
    if (!selectedRuleId && leaveRules[0]) setSelectedRuleId(leaveRules[0].id);
    if (!calcCategoryId && leaveRules[0]) setCalcCategoryId(leaveRules[0].id);
  }, [leaveRules, selectedRuleId, calcCategoryId]);

  const activeRule = leaveRules.find((r) => r.id === selectedRuleId) || leaveRules[0];
  const calcRule = leaveRules.find((r) => r.id === calcCategoryId) || leaveRules[0];

  // Calculate remaining months from calcDoj for pro-rata vs Jan 1st
  const computeProRata = () => {
    if (!calcRule) return { eligibleDays: 0, note: '' };
    const dt = new Date(calcDoj);
    const monthIndex = Number.isNaN(dt.getMonth()) ? 0 : dt.getMonth(); // 0=Jan .. 11=Dec
    const monthsActive = 12 - monthIndex;
    const isJan1 = monthIndex === 0 && dt.getDate() === 1;
    if (calcRule.accrualFrequency === 'Yearly' && isJan1) {
      return { eligibleDays: calcRule.annualQuota, note: 'Joined Jan 1st -> Full annual quota credited.' };
    }
    const proRated = Number(((calcRule.annualQuota / 12) * monthsActive).toFixed(1));
    return {
      eligibleDays: proRated,
      note: `${monthsActive} remaining month(s) in calendar year (${calcRule.accrualFrequency} cycle · ${calcRule.accrualBasis}).`,
    };
  };
  const proRataResult = computeProRata();

  const filteredHolidays = holidays.filter((h) => {
    const matchType = holTypeTab === 'All' || h.type === holTypeTab;
    const matchCity = holCityFilter === 'All Cities' || h.city === holCityFilter || h.city === 'All Cities';
    return matchType && matchCity;
  });

  const handleRuleCreate = (e) => {
    e.preventDefault();
    if (!newRule.leaveType.trim()) return;
    onCreateLeaveRule?.(newRule);
    setShowAddRule(false);
  };

  const handleHolidayCreate = (e) => {
    e.preventDefault();
    if (!newHol.name.trim()) return;
    onAddHoliday?.(newHol);
    setNewHol({ ...newHol, name: '' });
    setShowAddHol(false);
  };

  const handleProxySubmit = (e) => {
    e.preventDefault();
    onApplyProxyLeave?.(proxyForm);
  };

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Leave Tracker, Governance Rules &amp; Location Holidays</h2>
          <p>
            Credited, Carry-Forward, Taken, Left &amp; Auto-Lapse tracking · Central/State Labour Clauses · Admin Holidays &amp; Proxy Leaves.
          </p>
        </div>
        <div className="module-actions-row">
          <div className="subtab-bar">
            <button type="button" className={tab === 'overview' ? 'subtab-btn active' : 'subtab-btn'} onClick={() => setTab('overview')}>
              Balances &amp; Requests
            </button>
            <button type="button" className={tab === 'rules' ? 'subtab-btn active' : 'subtab-btn'} onClick={() => setTab('rules')}>
              Accrual &amp; Labour Clause
            </button>
            <button type="button" className={tab === 'holidays' ? 'subtab-btn active' : 'subtab-btn'} onClick={() => setTab('holidays')}>
              Holiday Calendar ({holidays.length})
            </button>
            {isAdmin && (
              <button type="button" className={tab === 'proxy' ? 'subtab-btn active' : 'subtab-btn'} onClick={() => setTab('proxy')}>
                Admin Proxy Leave
              </button>
            )}
          </div>
          <button type="button" className="btn-primary" onClick={onOpenApplyLeave}>
            <CalendarPlus size={15} /> Apply Leave
          </button>
        </div>
      </div>

      {/* TAB 1: BALANCES & APPROVALS */}
      {tab === 'overview' && (
        <>
          <div className="leave-cards-grid">
            {leaveBalances.map((lv) => {
              const left = Math.max(0, Number(lv.total) + Number(lv.carryForward || 0) - Number(lv.used));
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
                    <span>Auto-Lapsed: <b className="txt-red">{lv.lapsed || 0}d</b></span>
                  </div>
                  <div className="leave-progress">
                    <div
                      className="leave-progress-bar"
                      style={{ width: `${Math.min(100, (Number(lv.used) / Math.max(1, Number(lv.total))) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hrms-card">
            <div className="card-head">
              <h3>Leave Applications &amp; Approval Chain</h3>
              <span className="muted-sm">Displays who will approve &amp; proxy year-end flags</span>
            </div>
            <div className="table-scroll-wrap">
              <table className="hrms-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Employee</th>
                  <th>Leave Type</th>
                  <th>Dates</th>
                  <th>Days</th>
                  <th>Who Will Approve</th>
                  <th>Reason</th>
                  <th>Status</th>
                  {isApprover && <th>Action</th>}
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
                    <td><span className="muted-xs">{req.approverChain || 'Reporting Manager → HR Admin'}</span></td>
                    <td>{req.reason}</td>
                    <td>
                      <span
                        className={
                          String(req.status).includes('Approved')
                            ? 'pill-green'
                            : req.status === 'Rejected'
                            ? 'pill-red'
                            : 'pill-amber'
                        }
                      >
                        {req.status}
                      </span>
                    </td>
                    {isApprover && (
                      <td>
                        {req.status === 'Pending' ? (
                          <div className="action-btn-group">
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
                          </div>
                        ) : (
                          <span className="muted-sm">Processed</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: ADMIN LEAVE POLICY, ACCRUAL FREQUENCY, AUTO-LAPSE & LABOUR CLAUSE */}
      {tab === 'rules' && (
        <div className="leave-rules-stack">
          <div className="hrms-card">
            <div className="card-head">
              <h3>
                <Scale size={16} className="txt-blue" /> Leave Category Policy, Accrual &amp; Auto-Lapse Engine
              </h3>
              <div className="card-head-actions">
                <select
                  value={selectedRuleId}
                  onChange={(e) => setSelectedRuleId(e.target.value)}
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
                      <Plus size={13} /> Add Leave Rule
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
                      <option>Monthly</option>
                      <option>Half Yearly</option>
                      <option>Yearly</option>
                    </select>
                  </label>
                  <label>
                    Annual Count
                    <input
                      type="number"
                      value={newRule.annualQuota}
                      onChange={(e) => setNewRule({ ...newRule, annualQuota: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Max Accumulation
                    <input
                      type="number"
                      value={newRule.maxAccumulation}
                      onChange={(e) => setNewRule({ ...newRule, maxAccumulation: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Encashment Limit
                    <input
                      type="number"
                      value={newRule.encashmentLimit}
                      onChange={(e) => setNewRule({ ...newRule, encashmentLimit: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Labour Clause Bifurcation
                    <select
                      value={newRule.labourCategory}
                      onChange={(e) => setNewRule({ ...newRule, labourCategory: e.target.value })}
                    >
                      <option value="Employee">Employee (White-Collar / Salaried)</option>
                      <option value="Worker">Worker (Plant / Factories Act)</option>
                    </select>
                  </label>
                  <label>
                    Govt Clause
                    <select
                      value={newRule.govtClause}
                      onChange={(e) => setNewRule({ ...newRule, govtClause: e.target.value })}
                    >
                      <option>State Government</option>
                      <option>Central Government</option>
                    </select>
                  </label>
                  <label>
                    State / Act Name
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
                    Save Leave Policy Rule
                  </button>
                </div>
              </form>
            )}

            {activeRule && (
              <div className="rule-detail-grid">
                <div className="rule-kv-card"><span>Accrual Frequency</span><strong>{activeRule.accrualFrequency}</strong></div>
                <div className="rule-kv-card"><span>Annual Leave Count</span><strong>{activeRule.annualQuota} Days / yr</strong></div>
                <div className="rule-kv-card"><span>Joining Credit Basis</span><strong>{activeRule.accrualBasis}</strong></div>
                <div className="rule-kv-card"><span>Sick Leave Clause</span><strong>{activeRule.sickLeaveRule}</strong></div>
                <div className="rule-kv-card"><span>Max Accumulation &amp; Auto-Lapse</span><strong>Cap {activeRule.maxAccumulation}d · {activeRule.autoLapse ? 'Auto-Lapse ON' : 'No Lapse'}</strong></div>
                <div className="rule-kv-card"><span>Govt Statutory Clause</span><strong>{activeRule.govtClause} ({activeRule.stateName})</strong></div>
              </div>
            )}

            {isAdmin && (
              <div className="autolapse-action-bar">
                <div>
                  <strong>Year-End Max Accumulation &amp; Auto-Lapse Run</strong>
                  <span className="muted-xs"> Automatically expires excess leaves above configured cap ({activeRule?.maxAccumulation || 30} days).</span>
                </div>
                <button
                  type="button"
                  className="btn-outline btn-xs-pad"
                  onClick={() => onRunAutoLapse?.('el', activeRule?.maxAccumulation || 30)}
                >
                  <RefreshCw size={13} /> Execute EL Auto-Lapse Check
                </button>
              </div>
            )}
          </div>

          {/* Pro-Rata Mid-Year vs Jan 1st Accrual Calculator */}
          <div className="hrms-card">
            <div className="card-head">
              <h3>
                <Calculator size={16} className="txt-blue" /> Joining Date Accrual Calculator (Jan 1st vs Mid-Year Joiner)
              </h3>
            </div>
            <div className="prorata-calc-row">
              <label>
                Select Leave Category
                <select value={calcCategoryId} onChange={(e) => setCalcCategoryId(e.target.value)}>
                  {leaveRules.map((r) => (
                    <option key={r.id} value={r.id}>{r.leaveType} ({r.accrualFrequency})</option>
                  ))}
                </select>
              </label>
              <label>
                Date of Joining (DOJ)
                <input type="date" value={calcDoj} onChange={(e) => setCalcDoj(e.target.value)} />
              </label>
              <div className="prorata-result-box">
                <span>Eligible Accrued Leaves</span>
                <strong>{proRataResult.eligibleDays} Days</strong>
                <small>{proRataResult.note}</small>
              </div>
            </div>
          </div>

          {/* Labour Clause: Employee vs Worker + Hierarchy + Encashment */}
          <div className="hrms-card">
            <div className="card-head">
              <h3>
                <Briefcase size={16} className="txt-blue" /> Labour Clause Bifurcation — Employee vs Worker &amp; Hierarchy Encashment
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
                  <th>Max Accumulation</th>
                  <th>Max Encashment</th>
                  <th>Carry Forward</th>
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
                    <td>{rule.maxAccumulation} Days</td>
                    <td>{rule.encashmentLimit} Days</td>
                    <td>{rule.carryForwardLimit} Days</td>
                    <td>{rule.govtClause} · {rule.stateName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INTEGRATED HOLIDAY CALENDAR ON SAME PAGE (FIXED VS OPTIONAL LEGEND + ALL TAB + LOCATION FILTER) */}
      {tab === 'holidays' && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <CalendarDays size={16} className="txt-green" /> Location-Wise Holiday Calendar (Fixed &amp; Optional)
            </h3>
            <div className="card-head-actions">
              <span className="legend-dot-pill fixed">Fixed Mandatory</span>
              <span className="legend-dot-pill optional">Optional / Restricted</span>
              {isAdmin && (
                <button type="button" className="btn-primary btn-xs-pad" onClick={() => setShowAddHol((v) => !v)}>
                  <Plus size={13} /> Add Holiday
                </button>
              )}
            </div>
          </div>

          <div className="holiday-filter-bar">
            <div className="filter-chips">
              {['All', 'Fixed', 'Optional'].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={holTypeTab === t ? 'chip active' : 'chip'}
                  onClick={() => setHolTypeTab(t)}
                >
                  {t} ({t === 'All' ? holidays.length : holidays.filter((h) => h.type === t).length})
                </button>
              ))}
            </div>
            <label className="hol-city-label">
              <MapPin size={14} /> Location:
              <select value={holCityFilter} onChange={(e) => setHolCityFilter(e.target.value)}>
                <option value="All Cities">All Cities</option>
                <option value="Gurugram">Gurugram (Haryana)</option>
                <option value="Bengaluru">Bengaluru (Karnataka)</option>
                <option value="Mumbai">Mumbai (Maharashtra)</option>
              </select>
            </label>
          </div>

          {showAddHol && isAdmin && (
            <form className="inline-admin-form" onSubmit={handleHolidayCreate}>
              <div className="form-3col">
                <label>
                  Holiday Name
                  <input type="text" placeholder="e.g., Independence Day" value={newHol.name} onChange={(e) => setNewHol({ ...newHol, name: e.target.value })} required />
                </label>
                <label>
                  Date
                  <input type="text" placeholder="15 Aug 2027" value={newHol.date} onChange={(e) => setNewHol({ ...newHol, date: e.target.value })} required />
                </label>
                <label>
                  Location / City
                  <select value={newHol.city} onChange={(e) => setNewHol({ ...newHol, city: e.target.value })}>
                    <option>All Cities</option>
                    <option>Gurugram</option>
                    <option>Bengaluru</option>
                    <option>Mumbai</option>
                  </select>
                </label>
                <label>
                  Holiday Type
                  <select value={newHol.type} onChange={(e) => setNewHol({ ...newHol, type: e.target.value })}>
                    <option value="Fixed">Fixed</option>
                    <option value="Optional">Optional</option>
                  </select>
                </label>
                <label>
                  Govt Clause
                  <select value={newHol.govtClause} onChange={(e) => setNewHol({ ...newHol, govtClause: e.target.value })}>
                    <option>Central Government</option>
                    <option>Haryana State Act</option>
                    <option>Karnataka State Act</option>
                    <option>Maharashtra State Act</option>
                  </select>
                </label>
              </div>
              <div className="inline-form-actions">
                <button type="button" className="btn-outline btn-xs" onClick={() => setShowAddHol(false)}>Cancel</button>
                <button type="submit" className="btn-primary btn-xs-pad">Publish Holiday</button>
              </div>
            </form>
          )}

          <div className="holiday-cards-grid">
            {filteredHolidays.map((h) => (
              <div key={h.id} className={`holiday-full-card hrms-card ${h.type === 'Optional' ? 'hol-optional' : 'hol-fixed'}`}>
                <HolidayIcon type={h.icon} size={26} />
                <div className="holiday-full-info">
                  <div className="holiday-full-date">{h.date}</div>
                  <h4>{h.name}</h4>
                  <div className="holiday-full-badges">
                    <span className={h.type === 'Optional' ? 'pill-amber' : 'pill-green-soft'}>{h.type}</span>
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

      {/* TAB 4: ADMIN PROXY LEAVE FOR REPORTEES */}
      {tab === 'proxy' && isAdmin && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <UserPlus size={16} className="txt-blue" /> Admin Proxy Leave (Year-End Unused Leaves by Reportee)
            </h3>
            <span className="pill-purple">Admin Governance Action</span>
          </div>
          <p className="muted-sm" style={{ marginBottom: 14 }}>
            Apply a proxy leave when a reportee has not availed mandatory leave prior to year-end cut-off or auto-lapse.
          </p>
          <form className="modal-form" onSubmit={handleProxySubmit}>
            <div className="form-3col">
              <label>
                Select Reportee Name
                <select
                  value={proxyForm.reporteeName}
                  onChange={(e) => setProxyForm({ ...proxyForm, reporteeName: e.target.value })}
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.name}>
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
                  <option>Earned Leave</option>
                  <option>Casual Leave</option>
                  <option>Sick Leave</option>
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
              <textarea rows={2} value={proxyForm.reason} onChange={(e) => setProxyForm({ ...proxyForm, reason: e.target.value })} required />
            </label>
            <div>
              <button type="submit" className="btn-primary">
                <ShieldCheck size={15} /> Log Approved Proxy Leave for {proxyForm.reporteeName}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
