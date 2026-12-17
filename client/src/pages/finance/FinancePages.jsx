import React, { useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Lock,
  Plane,
  Plus,
  Receipt,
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

function computeIncomeTax(taxableIncome, regime, categoryObj) {
  const income = Math.max(0, Number(taxableIncome || 0));
  if (regime === 'new') {
    if (income <= (categoryObj?.rebateCapNew || 1200000)) return 0;
    let tax = 0;
    const brackets = [
      [400000, 0],
      [400000, 0.05],
      [400000, 0.1],
      [400000, 0.15],
      [400000, 0.2],
      [400000, 0.25],
      [Infinity, 0.3],
    ];
    let rem = income;
    for (const [span, rate] of brackets) {
      const slice = Math.min(rem, span);
      tax += slice * rate;
      rem -= slice;
      if (rem <= 0) break;
    }
    return Math.round(tax * (1 + (categoryObj?.cessRate || 0.04)));
  }

  // Old Regime slabs using category exemption limit
  const baseExempt = categoryObj?.exemptionOld || 250000;
  if (income <= (categoryObj?.rebateCapOld || 500000)) return 0;
  let oldTax = 0;
  if (income > 1000000) oldTax += (income - 1000000) * 0.3;
  if (income > 500000) oldTax += (Math.min(income, 1000000) - 500000) * 0.2;
  if (income > baseExempt) oldTax += (Math.min(income, 500000) - baseExempt) * 0.05;
  return Math.round(oldTax * (1 + (categoryObj?.cessRate || 0.04)));
}

export function PayrollView({
  persona,
  mobileVerified = false,
  onOpenPayslip,
  onShowToast,
}) {
  const [payrollTab, setPayrollTab] = useState('payslips'); // 'payslips' | 'investment' | 'tax-sheet'
  const [regime, setRegime] = useState('new'); // 'new' | 'old'
  const [selectedCategoryId, setSelectedCategoryId] = useState(TAXATION_CATEGORIES[0].id);

  // Old Regime Investment Declarations (disabled cleanly when regime === 'new')
  const [sec80C, setSec80C] = useState(150000);
  const [sec80D, setSec80D] = useState(25000);
  const [hraExempt, setHraExempt] = useState(120000);
  const [nps80CCD, setNps80CCD] = useState(50000);

  const annualGross = PAYSLIP_DATA.ctcAnnual;
  const activeCat =
    TAXATION_CATEGORIES.find((c) => c.id === selectedCategoryId) || TAXATION_CATEGORIES[0];

  const totalOldDeclarations =
    regime === 'old'
      ? Math.min(150000, Number(sec80C || 0)) +
        Math.min(75000, Number(sec80D || 0)) +
        Number(hraExempt || 0) +
        Math.min(50000, Number(nps80CCD || 0))
      : 0;

  const newTaxableIncome = Math.max(0, annualGross - activeCat.standardDeductionNew);
  const oldTaxableIncome = Math.max(
    0,
    annualGross - activeCat.standardDeductionOld - totalOldDeclarations
  );

  const newRegimeTax = computeIncomeTax(newTaxableIncome, 'new', activeCat);
  const oldRegimeTax = computeIncomeTax(oldTaxableIncome, 'old', activeCat);
  const selectedTax = regime === 'new' ? newRegimeTax : oldRegimeTax;
  const selectedTaxable = regime === 'new' ? newTaxableIncome : oldTaxableIncome;
  const monthlyTds = Math.round(selectedTax / 12);

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Unified Payroll Suite — Payslips, Investment &amp; Taxation</h2>
          <p>
            Payslips (View-Only), New vs Old Regime Investment Calculator, and Category-based Taxation Sheet — all inside Payroll.
          </p>
        </div>
        <div className="module-actions-row">
          <div className="subtab-bar">
            <button
              type="button"
              className={payrollTab === 'payslips' ? 'subtab-btn active' : 'subtab-btn'}
              onClick={() => setPayrollTab('payslips')}
            >
              <Wallet size={14} /> Payslips (View Only)
            </button>
            <button
              type="button"
              className={payrollTab === 'investment' ? 'subtab-btn active' : 'subtab-btn'}
              onClick={() => setPayrollTab('investment')}
            >
              <Calculator size={14} /> Investment Calculator
            </button>
            <button
              type="button"
              className={payrollTab === 'tax-sheet' ? 'subtab-btn active' : 'subtab-btn'}
              onClick={() => setPayrollTab('tax-sheet')}
            >
              <FileSpreadsheet size={14} /> Taxation Sheet
            </button>
          </div>
        </div>
      </div>

      {/* SUBTAB 1: PAYSLIPS (NO WEB DOWNLOAD, VIEW ONLY GUARD) */}
      {payrollTab === 'payslips' && (
        <div className="role-stack">
          <div className="payroll-hero hrms-card">
            <div>
              <span className="muted-xs">October 2026 Net Credited</span>
              <h3>{formatINR(PAYSLIP_DATA.netPay)}</h3>
              <p className="muted-sm">
                Annual CTC: {formatINR(PAYSLIP_DATA.ctcAnnual)} · Paid {PAYSLIP_DATA.payDate}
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
                    'Web download is disabled. Open Trusent Mobile App to save your encrypted Payslip PDF.',
                    'info'
                  )
                }
              >
                <Smartphone size={15} /> Mobile Download Only
              </button>
            </div>
          </div>

          <SecureDocumentGuard
            title="October 2026 Payslip Statement"
            employeeName={persona?.name || 'Ayush Kumar Jena'}
            employeeId={persona?.employeeId || 'EMP1001'}
            mobileVerified={mobileVerified}
          >
            <div className="hrms-card" style={{ border: 'none', boxShadow: 'none' }}>
              <div className="payslip-cols">
                <div>
                  <h4>Earnings</h4>
                  {PAYSLIP_DATA.earnings.map((e) => (
                    <div key={e.label} className="ps-row">
                      <span>{e.label}</span>
                      <strong>{formatINR(e.amount)}</strong>
                    </div>
                  ))}
                </div>
                <div>
                  <h4>Deductions</h4>
                  {PAYSLIP_DATA.deductions.map((d) => (
                    <div key={d.label} className="ps-row">
                      <span>{d.label}</span>
                      <strong>{formatINR(d.amount)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </SecureDocumentGuard>

          <div className="hrms-card">
            <div className="card-head">
              <h3>Payslip Archive (Web View Only · Mobile Download Only)</h3>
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
                  <th>Preview</th>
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

      {/* SUBTAB 2: INVESTMENT CALCULATOR (NEW VS OLD REGIME) */}
      {payrollTab === 'investment' && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <Calculator size={16} className="txt-blue" /> Investment Declaration &amp; Regime Calculator (FY 2026-27)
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
                Old Regime (With Declarations)
              </button>
            </div>
          </div>

          {regime === 'new' ? (
            <div className="regime-lock-banner">
              <ShieldAlert size={18} />
              <div>
                <strong>New Tax Regime Active — No Investment Declarations Applicable</strong>
                <p>
                  Under the New Regime, Chapter VI-A deductions (Section 80C, 80D, HRA, NPS 80CCD(1B)) are disabled.
                  You automatically receive the flat ₹75,000 Standard Deduction and Section 87A rebate benefits. Switch to{' '}
                  <b>Old Regime</b> above to enter investment declarations.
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
                HRA Rent Exemption Claimed (Annual)
                <input
                  type="number"
                  min={0}
                  value={hraExempt}
                  onChange={(e) => setHraExempt(Number(e.target.value))}
                />
              </label>
              <label>
                NPS 80CCD(1B) (Max ₹50,000)
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={nps80CCD}
                  onChange={(e) => setNps80CCD(Number(e.target.value))}
                />
              </label>
            </div>
          )}

          <div className="regime-compare-grid">
            <div className={`regime-compare-card ${regime === 'new' ? 'selected' : ''}`}>
              <span className="pill-blue-soft">New Regime Summary</span>
              <strong>{formatINR(newRegimeTax)} / yr Tax</strong>
              <p>Standard Deduction: ₹75,000 · Declarations: ₹0</p>
              <small>Net Taxable Income: {formatINR(newTaxableIncome)}</small>
            </div>
            <div className={`regime-compare-card ${regime === 'old' ? 'selected' : ''}`}>
              <span className="pill-amber">Old Regime Summary</span>
              <strong>{formatINR(oldRegimeTax)} / yr Tax</strong>
              <p>Standard Deduction: ₹50,000 · Validated Declarations: {formatINR(totalOldDeclarations)}</p>
              <small>Net Taxable Income: {formatINR(oldTaxableIncome)}</small>
            </div>
          </div>

          <div className="inline-form-actions" style={{ marginTop: 14 }}>
            <button type="button" className="btn-primary" onClick={() => setPayrollTab('tax-sheet')}>
              <FileSpreadsheet size={15} /> Open Category Taxation Sheet &rarr;
            </button>
          </div>
        </div>
      )}

      {/* SUBTAB 3: TAXATION SHEET AFTER SELECTING CATEGORY */}
      {payrollTab === 'tax-sheet' && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <FileSpreadsheet size={16} className="txt-green" /> Category-Based Taxation Sheet ({regime.toUpperCase()} REGIME)
            </h3>
            <div className="card-head-actions">
              <select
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
                value={regime}
                onChange={(e) => setRegime(e.target.value)}
                className="city-select"
              >
                <option value="new">New Tax Regime</option>
                <option value="old">Old Tax Regime</option>
              </select>
            </div>
          </div>

          <p className="muted-sm" style={{ marginBottom: 12 }}>
            <strong>Category Policy:</strong> {activeCat.notes}
          </p>

          <table className="hrms-table">
            <thead>
              <tr>
                <th>Taxation Sheet Line Item</th>
                <th>Amount / Value</th>
                <th>Statutory Rule Applied</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Taxpayer Category Selected</td>
                <td><strong>{activeCat.label}</strong></td>
                <td>{regime === 'new' ? 'Section 115BAC Default' : 'Traditional Slab Structure'}</td>
              </tr>
              <tr>
                <td>Annual Gross CTC</td>
                <td><strong>{formatINR(annualGross)}</strong></td>
                <td>Base + HRA + Allowances</td>
              </tr>
              <tr>
                <td>Standard Deduction</td>
                <td>
                  <strong>
                    -{formatINR(regime === 'new' ? activeCat.standardDeductionNew : activeCat.standardDeductionOld)}
                  </strong>
                </td>
                <td>Flat Salaried Standard Deduction</td>
              </tr>
              <tr>
                <td>Declared Investments (80C / 80D / HRA / NPS)</td>
                <td><strong>-{formatINR(totalOldDeclarations)}</strong></td>
                <td>
                  {regime === 'new'
                    ? 'Blocked (No investment declarations under New Regime)'
                    : 'Verified Old Regime Exemptions'}
                </td>
              </tr>
              <tr>
                <td>Net Taxable Income</td>
                <td><strong>{formatINR(selectedTaxable)}</strong></td>
                <td>Post Exemptions &amp; Standard Deduction</td>
              </tr>
              <tr>
                <td>Estimated Annual Income Tax (incl. 4% Cess)</td>
                <td><strong className="txt-blue">{formatINR(selectedTax)}</strong></td>
                <td>Monthly TDS Deduction: {formatINR(monthlyTds)} / mo</td>
              </tr>
            </tbody>
          </table>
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

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Travel Request'); // 'Travel Request' | 'Leave' | 'Medical Expenses'
  const [purpose, setPurpose] = useState('');
  const [travelCity, setTravelCity] = useState('Bengaluru');
  const [travelDates, setTravelDates] = useState('18 Dec - 20 Dec 2026');
  const [amount, setAmount] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || !amount) return;
    onAddReimbursement({
      title,
      category,
      purpose,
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

  const sumByCategory = (cat) =>
    reimbursements
      .filter((r) => r.category === cat)
      .reduce((acc, r) => acc + Number(r.amount || 0), 0);

  const totalClaimed = reimbursements.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const totalApproved = reimbursements
    .filter((r) => r.status === 'Approved')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const totalPending = reimbursements
    .filter((r) => r.status === 'Pending')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Reimbursements &amp; Claims (Travel Tour, Leave, Medical &amp; Summary Sheet)</h2>
          <p>
            Submit Travel Requests with Purpose of Tour, Leave/LTA claims, and Medical Expenses with live financial summary.
          </p>
        </div>
        <div className="module-actions-row">
          <button
            type="button"
            className="btn-outline"
            onClick={() => setShowSummarySheet((v) => !v)}
          >
            <FileSpreadsheet size={15} /> {showSummarySheet ? 'Hide' : 'View'} Summary Sheet
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowForm((v) => !v)}
          >
            <Plus size={15} /> New Travel / Expense Claim
          </button>
        </div>
      </div>

      {/* Summary Sheet */}
      {showSummarySheet && (
        <div className="hrms-card">
          <div className="card-head">
            <h3>
              <FileSpreadsheet size={16} className="txt-blue" /> Reimbursement &amp; Tour Summary Sheet
            </h3>
            <span className="pill-green-soft">Total Approved: ₹ {totalApproved.toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-sheet-grid">
            <div className="sheet-kpi-box">
              <span>Travel Request (Tour)</span>
              <strong>₹ {sumByCategory('Travel Request').toLocaleString('en-IN')}</strong>
            </div>
            <div className="sheet-kpi-box">
              <span>Leave / LTA Claims</span>
              <strong>₹ {sumByCategory('Leave').toLocaleString('en-IN')}</strong>
            </div>
            <div className="sheet-kpi-box">
              <span>Medical Expenses</span>
              <strong>₹ {sumByCategory('Medical Expenses').toLocaleString('en-IN')}</strong>
            </div>
            <div className="sheet-kpi-box highlight">
              <span>Total Claimed ({reimbursements.length}) · Pending ₹{totalPending.toLocaleString('en-IN')}</span>
              <strong>₹ {totalClaimed.toLocaleString('en-IN')}</strong>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <form className="hrms-card inline-admin-form" onSubmit={handleSubmit}>
          <div className="card-head">
            <h3>
              <Plane size={16} className="txt-blue" /> Submit Reimbursement / Travel Request Claim
            </h3>
          </div>
          <div className="form-3col">
            <label>
              Claim Category
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Travel Request">Travel Request</option>
                <option value="Leave">Leave (LTA / Encashment)</option>
                <option value="Medical Expenses">Medical Expenses</option>
              </select>
            </label>
            <label>
              Claim Title
              <input
                type="text"
                placeholder="e.g., Bengaluru Client Review Tour"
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
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="form-3col">
            <label>
              Purpose of Tour / Claim Justification
              <input
                type="text"
                placeholder="e.g., Client QBR & onsite sprint kickoff"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                required
              />
            </label>
            {category === 'Travel Request' && (
              <label>
                Tour City
                <input
                  type="text"
                  value={travelCity}
                  onChange={(e) => setTravelCity(e.target.value)}
                />
              </label>
            )}
            <label>
              Dates / Tour Window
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
              Submit Claim
            </button>
          </div>
        </form>
      )}

      <div className="hrms-card">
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
            {reimbursements.map((r) => (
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
  );
}
