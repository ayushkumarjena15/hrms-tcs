import React, { useState } from 'react';
import {
  BriefcaseMedical,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Lock,
  Plane,
  Plus,
  ShieldAlert,
  Smartphone,
  Wallet,
  XCircle,
} from 'lucide-react';
import SecureDocumentGuard from '../../components/common/SecureDocumentGuard';
import { isApproverRole } from '../../data/demoAccounts';
import { PAYSLIP_DATA, TAXATION_CATEGORIES } from '../../data/mockHrmsData';

export function formatINR(num) {
  return `₹ ${Number(num || 0).toLocaleString('en-IN')}.00`;
}

function buildSlabBreakdown(taxableIncome, regime, categoryObj) {
  const income = Math.max(0, Number(taxableIncome || 0));

  if (regime === 'new') {
    const brackets = [
      { label: 'Up to ₹4,00,000', span: 400000, rate: 0 },
      { label: '₹4,00,001 – ₹8,00,000', span: 400000, rate: 0.05 },
      { label: '₹8,00,001 – ₹12,00,000', span: 400000, rate: 0.1 },
      { label: '₹12,00,001 – ₹16,00,000', span: 400000, rate: 0.15 },
      { label: '₹16,00,001 – ₹20,00,000', span: 400000, rate: 0.2 },
      { label: 'Above ₹20,00,000', span: Infinity, rate: 0.3 },
    ];
    let rem = income;
    let rawTax = 0;
    const rows = brackets.map((b) => {
      const taxableSlice = Math.min(rem, b.span);
      const slabTax = Math.round(taxableSlice * b.rate);
      rem = Math.max(0, rem - taxableSlice);
      rawTax += slabTax;
      return { ...b, taxableSlice, slabTax };
    });

    const rebateApplied = income <= (categoryObj?.rebateCapNew || 1200000) ? rawTax : 0;
    const taxAfterRebate = Math.max(0, rawTax - rebateApplied);
    const cess = Math.round(taxAfterRebate * (categoryObj?.cessRate || 0.04));
    return {
      rows,
      rawTax,
      rebateApplied,
      cess,
      totalTax: taxAfterRebate + cess,
    };
  }

  // Old Regime Slabs based on selected taxpayer category exemption
  const baseExempt = categoryObj?.exemptionOld || 250000;
  const oldBrackets = [
    { label: `Up to ₹${baseExempt.toLocaleString('en-IN')}`, span: baseExempt, rate: 0 },
    ...(baseExempt < 500000
      ? [{ label: `₹${(baseExempt + 1).toLocaleString('en-IN')} – ₹5,00,000`, span: 500000 - baseExempt, rate: 0.05 }]
      : []),
    { label: '₹5,00,001 – ₹10,00,000', span: 500000, rate: 0.2 },
    { label: 'Above ₹10,00,000', span: Infinity, rate: 0.3 },
  ];

  let rem = income;
  let rawTax = 0;
  const rows = oldBrackets.map((b) => {
    const taxableSlice = Math.min(rem, b.span);
    const slabTax = Math.round(taxableSlice * b.rate);
    rem = Math.max(0, rem - taxableSlice);
    rawTax += slabTax;
    return { ...b, taxableSlice, slabTax };
  });

  const rebateApplied = income <= (categoryObj?.rebateCapOld || 500000) ? rawTax : 0;
  const taxAfterRebate = Math.max(0, rawTax - rebateApplied);
  const cess = Math.round(taxAfterRebate * (categoryObj?.cessRate || 0.04));
  return {
    rows,
    rawTax,
    rebateApplied,
    cess,
    totalTax: taxAfterRebate + cess,
  };
}

export function PayrollView({
  persona,
  mobileVerified = false,
  onOpenPayslip,
  onShowToast,
}) {
  // Default 'all' renders Payslip + Taxation + Investment Calculator + Category Taxation Sheet on this single Payroll page
  const [sectionView, setSectionView] = useState('all'); // 'all' | 'payslips' | 'investment' | 'tax-sheet'
  const [regime, setRegime] = useState('new'); // 'new' | 'old'
  const [selectedCategoryId, setSelectedCategoryId] = useState(TAXATION_CATEGORIES[0].id);

  // Old Regime Investment Declarations (only active in Old Regime; zeroed & disabled in New Regime)
  const [sec80C, setSec80C] = useState(150000);
  const [sec80D, setSec80D] = useState(25000);
  const [hraExempt, setHraExempt] = useState(120000);
  const [nps80CCD, setNps80CCD] = useState(50000);
  const [homeLoan24B, setHomeLoan24B] = useState(0);

  const annualGross = PAYSLIP_DATA.ctcAnnual;
  const activeCat =
    TAXATION_CATEGORIES.find((c) => c.id === selectedCategoryId) || TAXATION_CATEGORIES[0];

  const potentialOldDeclarations =
    Math.min(150000, Number(sec80C || 0)) +
    Math.min(75000, Number(sec80D || 0)) +
    Math.max(0, Number(hraExempt || 0)) +
    Math.min(50000, Number(nps80CCD || 0)) +
    Math.min(200000, Math.max(0, Number(homeLoan24B || 0)));

  const totalOldDeclarations = regime === 'old' ? potentialOldDeclarations : 0;

  const newTaxableIncome = Math.max(0, annualGross - activeCat.standardDeductionNew);
  const oldTaxableIncome = Math.max(
    0,
    annualGross - activeCat.standardDeductionOld - potentialOldDeclarations
  );

  const newBreakdown = buildSlabBreakdown(newTaxableIncome, 'new', activeCat);
  const oldBreakdown = buildSlabBreakdown(oldTaxableIncome, 'old', activeCat);

  const activeBreakdown = regime === 'new' ? newBreakdown : oldBreakdown;
  const selectedTaxable = regime === 'new' ? newTaxableIncome : oldTaxableIncome;
  const monthlyTds = Math.round(activeBreakdown.totalTax / 12);

  const totalEarnings = PAYSLIP_DATA.earnings.reduce((s, e) => s + e.amount, 0);
  const totalDeductions = PAYSLIP_DATA.deductions.reduce((s, d) => s + d.amount, 0);

  const showPayslip = sectionView === 'all' || sectionView === 'payslips';
  const showInvestment = sectionView === 'all' || sectionView === 'investment';
  const showTaxSheet = sectionView === 'all' || sectionView === 'tax-sheet';

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Payroll, Payslips, Investment Calculator &amp; Taxation</h2>
          <p>
            Unified single-page Payroll workspace combining View-Only Payslips, New vs Old Regime Investment Calculator, and Category Taxation Sheet.
          </p>
        </div>
        <div className="subtab-bar">
          <button
            type="button"
            className={sectionView === 'all' ? 'subtab-btn active' : 'subtab-btn'}
            onClick={() => setSectionView('all')}
          >
            All Payroll Modules
          </button>
          <button
            type="button"
            className={sectionView === 'payslips' ? 'subtab-btn active' : 'subtab-btn'}
            onClick={() => setSectionView('payslips')}
          >
            <Wallet size={14} /> Payslip
          </button>
          <button
            type="button"
            className={sectionView === 'investment' ? 'subtab-btn active' : 'subtab-btn'}
            onClick={() => setSectionView('investment')}
          >
            <Calculator size={14} /> Investment Calculator
          </button>
          <button
            type="button"
            className={sectionView === 'tax-sheet' ? 'subtab-btn active' : 'subtab-btn'}
            onClick={() => setSectionView('tax-sheet')}
          >
            <FileSpreadsheet size={14} /> Taxation Sheet
          </button>
        </div>
      </div>

      {/* Top Payroll & Taxation Snapshot KPI Strip */}
      <div className="four-col-grid">
        <div className="hrms-card">
          <span className="muted-xs">Annual Gross CTC</span>
          <strong style={{ fontSize: '1.25rem', marginTop: 4 }}>{formatINR(annualGross)}</strong>
          <span className="muted-xs">FY 2026–27 Projected</span>
        </div>
        <div className="hrms-card">
          <span className="muted-xs">October 2026 Net Take-Home</span>
          <strong className="txt-green" style={{ fontSize: '1.25rem', marginTop: 4 }}>
            {formatINR(PAYSLIP_DATA.netPay)}
          </strong>
          <span className="muted-xs">View-Only on Web</span>
        </div>
        <div className="hrms-card">
          <span className="muted-xs">Selected Tax Regime</span>
          <strong className="txt-blue" style={{ fontSize: '1.1rem', marginTop: 4 }}>
            {regime === 'new' ? 'New Regime (No Declarations)' : 'Old Regime (Declarations Active)'}
          </strong>
          <span className="muted-xs">
            Declared: {regime === 'new' ? '₹ 0 (Blocked)' : formatINR(totalOldDeclarations)}
          </span>
        </div>
        <div className="hrms-card">
          <span className="muted-xs">Computed Tax · {activeCat.label.split('(')[0].trim()}</span>
          <strong style={{ fontSize: '1.25rem', marginTop: 4 }}>{formatINR(activeBreakdown.totalTax)} / yr</strong>
          <span className="muted-xs">Est. Monthly TDS: {formatINR(monthlyTds)}</span>
        </div>
      </div>

      {/* SECTION 1: PAYSLIP (VIEW-ONLY, NO WEB DOWNLOAD) */}
      {showPayslip && (
        <div className="role-stack">
          <div className="payroll-hero hrms-card">
            <div>
              <span className="muted-xs">Latest Salary Statement · {PAYSLIP_DATA.month}</span>
              <h3>{formatINR(PAYSLIP_DATA.netPay)}</h3>
              <p className="muted-sm">
                Annual CTC: {formatINR(PAYSLIP_DATA.ctcAnnual)} · Credited {PAYSLIP_DATA.payDate}
              </p>
            </div>
            <div className="payroll-hero-btns">
              <button type="button" className="btn-primary" onClick={onOpenPayslip}>
                <Eye size={15} /> Open View-Only Payslip
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() =>
                  onShowToast?.(
                    'Web download is restricted. Open the Trusent Mobile App to download encrypted Payslip PDFs.',
                    'info'
                  )
                }
              >
                <Smartphone size={15} /> Mobile App Download Only
              </button>
            </div>
          </div>

          <SecureDocumentGuard
            title={`${PAYSLIP_DATA.month} Payslip Statement`}
            employeeName={persona?.name || 'Ayush Kumar Jena'}
            employeeId={persona?.employeeId || 'EMP1001'}
            mobileVerified={mobileVerified}
          >
            <div className="hrms-card" style={{ border: 'none', boxShadow: 'none' }}>
              <div className="ps-tables">
                <div>
                  <h4>Earnings</h4>
                  {PAYSLIP_DATA.earnings.map((e) => (
                    <div key={e.label} className="ps-row">
                      <span>{e.label}</span>
                      <strong>{formatINR(e.amount)}</strong>
                    </div>
                  ))}
                  <div className="ps-row total">
                    <span>Gross Monthly Earnings</span>
                    <strong>{formatINR(totalEarnings)}</strong>
                  </div>
                </div>
                <div>
                  <h4>Deductions</h4>
                  {PAYSLIP_DATA.deductions.map((d) => (
                    <div key={d.label} className="ps-row">
                      <span>{d.label}</span>
                      <strong>{formatINR(d.amount)}</strong>
                    </div>
                  ))}
                  <div className="ps-row total">
                    <span>Total Monthly Deductions</span>
                    <strong>{formatINR(totalDeductions)}</strong>
                  </div>
                </div>
              </div>
            </div>
          </SecureDocumentGuard>

          <div className="hrms-card">
            <div className="card-head">
              <h3>Payslip Archive (Web View-Only · Mobile Download Only)</h3>
              <span className="pill-slate">
                <Lock size={12} /> Web Export Blocked
              </span>
            </div>
            <div className="table-scroll-wrap">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Pay Period</th>
                    <th>Gross Pay</th>
                    <th>Net Pay</th>
                    <th>Status</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {PAYSLIP_DATA.history.map((h) => (
                    <tr key={h.month}>
                      <td><strong>{h.month}</strong></td>
                      <td>{formatINR(h.gross)}</td>
                      <td><strong>{formatINR(h.net)}</strong></td>
                      <td><span className="pill-green">{h.status}</span></td>
                      <td>
                        <button type="button" className="btn-outline btn-xs" onClick={onOpenPayslip}>
                          <Eye size={13} /> View Only
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: INVESTMENT CALCULATOR (NEW VS OLD REGIME) */}
      {showInvestment && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <Calculator size={16} className="txt-blue" /> Investment Calculator — New vs Old Tax Regime
            </h3>
            <div className="subtab-bar">
              <button
                type="button"
                className={regime === 'new' ? 'subtab-btn active' : 'subtab-btn'}
                onClick={() => setRegime('new')}
              >
                New Regime (No Declarations)
              </button>
              <button
                type="button"
                className={regime === 'old' ? 'subtab-btn active' : 'subtab-btn'}
                onClick={() => setRegime('old')}
              >
                Old Regime (Investment Declarations)
              </button>
            </div>
          </div>

          {regime === 'new' ? (
            <div className="regime-lock-banner">
              <ShieldAlert size={18} />
              <div>
                <strong>New Tax Regime Active — No Investment Declarations Permitted</strong>
                <p style={{ margin: '4px 0 0' }}>
                  Under the New Regime, Chapter VI-A investment declarations (80C, 80D, HRA, NPS, Home Loan 24b) are disabled and counted as{' '}
                  <b>₹ 0</b>. Switch to <b>Old Regime</b> above to enter investment declarations and recalculate below.
                </p>
              </div>
            </div>
          ) : (
            <div className="inv-decl-grid">
              <label>
                Section 80C (PPF, ELSS, LIC · Max ₹1,50,000)
                <input
                  type="number"
                  min={0}
                  max={150000}
                  value={sec80C}
                  onChange={(e) => setSec80C(Number(e.target.value))}
                />
              </label>
              <label>
                Section 80D (Medical Insurance · Max ₹75,000)
                <input
                  type="number"
                  min={0}
                  max={75000}
                  value={sec80D}
                  onChange={(e) => setSec80D(Number(e.target.value))}
                />
              </label>
              <label>
                HRA Rent Exemption (Annual)
                <input
                  type="number"
                  min={0}
                  value={hraExempt}
                  onChange={(e) => setHraExempt(Number(e.target.value))}
                />
              </label>
              <label>
                NPS u/s 80CCD(1B) (Max ₹50,000)
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={nps80CCD}
                  onChange={(e) => setNps80CCD(Number(e.target.value))}
                />
              </label>
              <label>
                Home Loan Interest u/s 24(b) (Max ₹2,00,000)
                <input
                  type="number"
                  min={0}
                  max={200000}
                  value={homeLoan24B}
                  onChange={(e) => setHomeLoan24B(Number(e.target.value))}
                />
              </label>
            </div>
          )}

          <div className="regime-compare-grid">
            <div className={`regime-compare-card ${regime === 'new' ? 'selected' : ''}`}>
              <span className="pill-blue-soft">New Regime (No Declarations)</span>
              <strong>{formatINR(newBreakdown.totalTax)} / yr Tax</strong>
              <p>Standard Deduction: {formatINR(activeCat.standardDeductionNew)} · Investment Declarations: ₹ 0</p>
              <small>Net Taxable Income: {formatINR(newTaxableIncome)}</small>
            </div>
            <div className={`regime-compare-card ${regime === 'old' ? 'selected' : ''}`}>
              <span className="pill-amber">Old Regime (With Declarations)</span>
              <strong>{formatINR(oldBreakdown.totalTax)} / yr Tax</strong>
              <p>
                Standard Deduction: {formatINR(activeCat.standardDeductionOld)} · Old Declarations:{' '}
                {formatINR(potentialOldDeclarations)}
              </p>
              <small>Net Taxable Income: {formatINR(oldTaxableIncome)}</small>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: TAXATION SHEET AFTER SELECTING CATEGORY */}
      {showTaxSheet && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <FileSpreadsheet size={16} className="txt-green" /> Taxation Sheet — Select Taxpayer Category
            </h3>
            <div className="card-head-actions">
              <select
                aria-label="Select Taxpayer Category"
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="city-select"
              >
                {TAXATION_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Taxation Sheet Regime"
                value={regime}
                onChange={(e) => setRegime(e.target.value)}
                className="city-select"
              >
                <option value="new">New Tax Regime (No Declarations)</option>
                <option value="old">Old Tax Regime (With Declarations)</option>
              </select>
            </div>
          </div>

          <p className="muted-sm" style={{ marginBottom: 12 }}>
            <strong>Selected Category Clause ({activeCat.label}):</strong> {activeCat.notes}
          </p>

          <div className="table-scroll-wrap">
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Taxation Sheet Computation Line</th>
                  <th>Amount / Value</th>
                  <th>Rule Applied</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Taxpayer Category</td>
                  <td><strong>{activeCat.label}</strong></td>
                  <td>{regime === 'new' ? 'New Regime (Section 115BAC)' : `Old Regime (Base Exemption ${formatINR(activeCat.exemptionOld)})`}</td>
                </tr>
                <tr>
                  <td>Annual Gross CTC</td>
                  <td><strong>{formatINR(annualGross)}</strong></td>
                  <td>Basic + HRA + Special Allowances + Bonus</td>
                </tr>
                <tr>
                  <td>Standard Deduction</td>
                  <td>
                    <strong>
                      -{formatINR(regime === 'new' ? activeCat.standardDeductionNew : activeCat.standardDeductionOld)}
                    </strong>
                  </td>
                  <td>Statutory Salaried Deduction</td>
                </tr>
                <tr>
                  <td>Declared Investments (80C / 80D / HRA / NPS / 24b)</td>
                  <td><strong>-{formatINR(totalOldDeclarations)}</strong></td>
                  <td>
                    {regime === 'new'
                      ? 'Disabled under New Regime (Zero investment declarations allowed)'
                      : 'Validated Old Regime Investment Declarations'}
                  </td>
                </tr>
                <tr>
                  <td>Net Taxable Income</td>
                  <td><strong>{formatINR(selectedTaxable)}</strong></td>
                  <td>Income subject to selected category slabs</td>
                </tr>
                {activeBreakdown.rows.map((sl) => (
                  <tr key={sl.label}>
                    <td style={{ paddingLeft: 24 }}>Slab: {sl.label} ({Math.round(sl.rate * 100)}%)</td>
                    <td>{formatINR(sl.slabTax)}</td>
                    <td className="muted-xs">On {formatINR(sl.taxableSlice)}</td>
                  </tr>
                ))}
                <tr>
                  <td>Section 87A Rebate &amp; 4% Health/Education Cess</td>
                  <td>
                    <strong>
                      Rebate: -{formatINR(activeBreakdown.rebateApplied)} · Cess: +{formatINR(activeBreakdown.cess)}
                    </strong>
                  </td>
                  <td>Applied per FY 2026–27 category threshold</td>
                </tr>
                <tr>
                  <td><strong>Final Annual Tax Liability</strong></td>
                  <td><strong className="txt-blue">{formatINR(activeBreakdown.totalTax)}</strong></td>
                  <td><strong>Monthly TDS Deduction: {formatINR(monthlyTds)} / mo</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function ReimbursementsView({
  personaKey = 'employee',
  reimbursements = [],
  onAddReimbursement,
  onUpdateStatus,
}) {
  const isApprover = isApproverRole(personaKey);
  const [showForm, setShowForm] = useState(false);
  const [showSummarySheet, setShowSummarySheet] = useState(true);
  const [catFilter, setCatFilter] = useState('All');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Travel Request'); // 'Travel Request' | 'Leave' | 'Medical Expenses'
  const [purpose, setPurpose] = useState('');
  const [travelCity, setTravelCity] = useState('Bengaluru');
  const [travelDates, setTravelDates] = useState('18 Dec - 20 Dec 2026');
  const [amount, setAmount] = useState('');

  const openQuickClaim = (cat) => {
    setCategory(cat);
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || !amount || !purpose.trim()) return;
    onAddReimbursement({
      title,
      category,
      purpose: purpose.trim(),
      travelCity: category === 'Travel Request' ? travelCity : '—',
      travelDates,
      amount: Number(amount),
      date: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    });
    setTitle('');
    setPurpose('');
    setAmount('');
    setShowForm(false);
  };

  const CATEGORIES = ['Travel Request', 'Leave', 'Medical Expenses'];
  const getCatStats = (cat) => {
    const rows = reimbursements.filter((r) => r.category === cat);
    const sum = (fn) => rows.filter(fn).reduce((a, r) => a + Number(r.amount || 0), 0);
    return {
      category: cat,
      count: rows.length,
      approved: sum((r) => r.status === 'Approved'),
      pending: sum((r) => r.status === 'Pending'),
      rejected: sum((r) => r.status === 'Rejected'),
      total: sum(() => true),
    };
  };

  const summaryRows = CATEGORIES.map(getCatStats);
  const totalClaimed = reimbursements.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const totalApproved = reimbursements
    .filter((r) => r.status === 'Approved')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const totalPending = reimbursements
    .filter((r) => r.status === 'Pending')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);

  const visibleClaims = reimbursements.filter((r) => catFilter === 'All' || r.category === catFilter);

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Reimbursements &amp; Claims — Travel Tour, Leave &amp; Medical</h2>
          <p>
            Submit Travel Requests with Purpose of Tour, Leave/LTA claims, Medical Expenses, and view the live Summary Sheet.
          </p>
        </div>
        <div className="module-actions-row">
          <button
            type="button"
            className="btn-outline"
            onClick={() => setShowSummarySheet((v) => !v)}
          >
            <FileSpreadsheet size={15} /> {showSummarySheet ? 'Hide' : 'Show'} Summary Sheet
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowForm((v) => !v)}
          >
            <Plus size={15} /> New Reimbursement / Claim
          </button>
        </div>
      </div>

      {/* Category Quick Actions: Travel Request | Leave | Medical Expenses */}
      <div className="request-category-tiles">
        <button type="button" className="req-cat-tile" onClick={() => openQuickClaim('Travel Request')}>
          <Plane size={18} className="txt-blue" />
          <div>
            <strong>+ Travel Request</strong>
            <span>Specify Purpose of Tour, City &amp; Dates</span>
          </div>
        </button>
        <button type="button" className="req-cat-tile" onClick={() => openQuickClaim('Leave')}>
          <CalendarClock size={18} className="txt-amber" />
          <div>
            <strong>+ Leave / LTA Claim</strong>
            <span>Travel Allowance or Leave Encashment Claim</span>
          </div>
        </button>
        <button type="button" className="req-cat-tile" onClick={() => openQuickClaim('Medical Expenses')}>
          <BriefcaseMedical size={18} className="txt-green" />
          <div>
            <strong>+ Medical Expenses</strong>
            <span>OPD, Diagnostic &amp; Hospitalization Bills</span>
          </div>
        </button>
      </div>

      {/* Summary Sheet (KPIs + Category Summary Breakdown Table) */}
      {showSummarySheet && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <FileSpreadsheet size={16} className="txt-blue" /> Reimbursement &amp; Claim Summary Sheet
            </h3>
            <span className="pill-green-soft">Total Approved: ₹ {totalApproved.toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-sheet-grid" style={{ marginBottom: 14 }}>
            <div className="sheet-kpi-box">
              <span>Travel Request (Tour)</span>
              <strong>₹ {summaryRows[0].total.toLocaleString('en-IN')}</strong>
            </div>
            <div className="sheet-kpi-box">
              <span>Leave Claims</span>
              <strong>₹ {summaryRows[1].total.toLocaleString('en-IN')}</strong>
            </div>
            <div className="sheet-kpi-box">
              <span>Medical Expenses</span>
              <strong>₹ {summaryRows[2].total.toLocaleString('en-IN')}</strong>
            </div>
            <div className="sheet-kpi-box highlight">
              <span>Grand Total ({reimbursements.length} Claims · Pending ₹{totalPending.toLocaleString('en-IN')})</span>
              <strong>₹ {totalClaimed.toLocaleString('en-IN')}</strong>
            </div>
          </div>

          <div className="table-scroll-wrap">
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Claim Category</th>
                  <th>Total Requests</th>
                  <th>Approved (₹)</th>
                  <th>Pending (₹)</th>
                  <th>Rejected (₹)</th>
                  <th>Total Claimed (₹)</th>
                </tr>
              </thead>
              <tbody>
                {summaryRows.map((row) => (
                  <tr key={row.category}>
                    <td><strong>{row.category}</strong></td>
                    <td>{row.count}</td>
                    <td className="txt-green">₹ {row.approved.toLocaleString('en-IN')}</td>
                    <td className="txt-amber">₹ {row.pending.toLocaleString('en-IN')}</td>
                    <td className="txt-red">₹ {row.rejected.toLocaleString('en-IN')}</td>
                    <td><strong>₹ {row.total.toLocaleString('en-IN')}</strong></td>
                  </tr>
                ))}
                <tr>
                  <td><strong>Summary Total</strong></td>
                  <td><strong>{reimbursements.length}</strong></td>
                  <td><strong className="txt-green">₹ {totalApproved.toLocaleString('en-IN')}</strong></td>
                  <td><strong className="txt-amber">₹ {totalPending.toLocaleString('en-IN')}</strong></td>
                  <td><strong>₹ {(totalClaimed - totalApproved - totalPending).toLocaleString('en-IN')}</strong></td>
                  <td><strong>₹ {totalClaimed.toLocaleString('en-IN')}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <form className="hrms-card inline-admin-form" onSubmit={handleSubmit}>
          <div className="card-head">
            <h3>
              <Plane size={16} className="txt-blue" /> Submit {category} Claim
            </h3>
          </div>
          <div className="form-3col">
            <label>
              Claim Type
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Travel Request">Travel Request</option>
                <option value="Leave">Leave</option>
                <option value="Medical Expenses">Medical Expenses</option>
              </select>
            </label>
            <label>
              Claim Title
              <input
                type="text"
                placeholder={
                  category === 'Travel Request'
                    ? 'e.g., Bengaluru Client Architecture Workshop'
                    : category === 'Medical Expenses'
                    ? 'e.g., Annual Diagnostic Checkup Bill'
                    : 'e.g., Annual LTA Family Travel Claim'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </label>
            <label>
              Amount (INR ₹)
              <input
                type="number"
                placeholder="6500"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="form-3col">
            <label>
              {category === 'Travel Request' ? 'Purpose of Tour (Mandatory)' : 'Purpose / Justification'}
              <input
                type="text"
                placeholder={
                  category === 'Travel Request'
                    ? 'e.g., Client QBR & onsite engineering kickoff'
                    : 'State medical / leave claim details'
                }
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                required
              />
            </label>
            {category === 'Travel Request' && (
              <label>
                Tour Destination City
                <input
                  type="text"
                  value={travelCity}
                  onChange={(e) => setTravelCity(e.target.value)}
                />
              </label>
            )}
            <label>
              {category === 'Travel Request' ? 'Tour Dates' : 'Bill / Leave Period'}
              <input
                type="text"
                value={travelDates}
                onChange={(e) => setTravelDates(e.target.value)}
              />
            </label>
          </div>

          <div className="inline-form-actions">
            <button type="button" className="btn-outline btn-xs" onClick={() => setShowForm(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary btn-xs-pad">
              Submit {category}
            </button>
          </div>
        </form>
      )}

      <div className="hrms-card">
        <div className="card-head">
          <h3>Claims &amp; Tour Requests ({visibleClaims.length})</h3>
          <div className="filter-chips">
            {['All', ...CATEGORIES].map((cat) => (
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
                <th>ID</th>
                <th>Category</th>
                <th>Title &amp; Dates</th>
                <th>Purpose of Tour / Claim</th>
                <th>Amount</th>
                <th>Status</th>
                {isApprover && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {visibleClaims.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.id}</strong></td>
                  <td><span className="pill-blue-soft">{r.category}</span></td>
                  <td>
                    <strong>{r.title}</strong>
                    <div className="muted-xs">
                      {r.travelCity && r.travelCity !== '—' ? `${r.travelCity} · ` : ''}
                      {r.travelDates || r.date}
                    </div>
                  </td>
                  <td>{r.purpose || 'Standard policy claim'}</td>
                  <td><strong>₹ {Number(r.amount).toLocaleString('en-IN')}</strong></td>
                  <td>
                    <span
                      className={
                        r.status === 'Approved'
                          ? 'pill-green'
                          : r.status === 'Rejected'
                          ? 'pill-red'
                          : 'pill-amber'
                      }
                    >
                      {r.status}
                    </span>
                  </td>
                  {isApprover && (
                    <td>
                      {r.status === 'Pending' ? (
                        <div className="action-btn-group">
                          <button
                            type="button"
                            className="btn-xs btn-approve"
                            onClick={() => onUpdateStatus(r.id, 'Approved')}
                          >
                            <CheckCircle2 size={13} /> Accept
                          </button>
                          <button
                            type="button"
                            className="btn-xs btn-reject"
                            onClick={() => onUpdateStatus(r.id, 'Rejected')}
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
    </div>
  );
}
