import React, { useEffect, useState } from 'react';
import { Download, PlayCircle, Plus, CheckCircle2, XCircle } from 'lucide-react';
import { PAYSLIPS } from '../../data/mockHrmsData';

export function PayslipsAndPayrollView({
  persona,
  personaKey,
  employees = [],
  payrollReleased,
  onReleasePayroll,
  onOpenPayslip,
}) {
  if (personaKey === 'admin') {
    const totalPayroll = employees.reduce((sum, e) => sum + e.salaryMonthly, 0);
    return (
      <div className="module-page">
        <div className="module-header">
          <div>
            <h2>Payroll Run — November 2026</h2>
            <p>Review team net salaries and release the monthly payroll disbursement batch.</p>
          </div>
          <button
            type="button"
            className={payrollReleased ? 'btn-outline' : 'btn-primary'}
            onClick={onReleasePayroll}
            disabled={payrollReleased}
          >
            <PlayCircle size={15} />
            {payrollReleased ? 'Payroll Batch Released ✓' : `Release ₹ ${totalPayroll.toLocaleString('en-IN')}`}
          </button>
        </div>

        <div className="hrms-card">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Emp ID</th>
                <th>Employee Name</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Net Monthly Pay</th>
                <th>Batch Status</th>
              </tr>
            </thead>
            <tbody>
              {employees.length === 0 ? (
                <tr>
                  <td colSpan="6">
                    <div className="admin-empty-box">No employees added yet. Add employees before running payroll.</div>
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id}>
                    <td><strong>{emp.id}</strong></td>
                    <td>{emp.name}</td>
                    <td>{emp.department}</td>
                    <td>{emp.designation}</td>
                    <td><strong>₹ {emp.salaryMonthly.toLocaleString('en-IN')}.00</strong></td>
                    <td>
                      <span className={payrollReleased ? 'pill-green' : 'pill-amber'}>
                        {payrollReleased ? 'Released' : 'Pending Approval'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Payslips &amp; Payroll Summary</h2>
          <p>
            {PAYSLIPS.length > 0
              ? `CTC (Annual): ₹ ${PAYSLIPS[0].ctcAnnual.toLocaleString('en-IN')}.00 · Bank: ${persona.bank.bankName} (${persona.bank.accountNumber})`
              : `Bank: ${persona.bank.bankName} (${persona.bank.accountNumber})`}
          </p>
        </div>
      </div>

      {PAYSLIPS.length === 0 ? (
        <div className="hrms-card">
          <div className="admin-empty-box">No payslips have been released yet.</div>
        </div>
      ) : (
        <div className="two-col-grid">
          {PAYSLIPS.map((ps) => (
            <div key={ps.id} className="hrms-card">
              <div className="card-head">
                <h3>{ps.month}</h3>
                <span className="pill-green">Credited</span>
              </div>
              <div className="payroll-box">
                <div className="payroll-col">
                  <span className="payroll-lbl">Net Salary</span>
                  <strong className="payroll-net">₹ {ps.netSalary.toLocaleString('en-IN')}.00</strong>
                  <span className="muted">Released {ps.releasedOn}</span>
                </div>
                <div className="payroll-col right">
                  <span className="payroll-lbl">Paid Days</span>
                  <strong>{ps.paidDays} Days</strong>
                </div>
              </div>
              <button type="button" className="btn-primary" onClick={() => onOpenPayslip(ps)}>
                <Download size={14} /> View &amp; Download Payslip
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TaxInvestmentsView({ taxRegime, onSaveTaxRegime, onShowToast }) {
  const [regime, setRegime] = useState(taxRegime || 'New Tax Regime (Default)');

  useEffect(() => {
    if (taxRegime) setRegime(taxRegime);
  }, [taxRegime]);

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Tax & Investments (FY 2026–27)</h2>
          <p>Review tax regime selection and investment declarations.</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            if (onSaveTaxRegime) {
              onSaveTaxRegime(regime);
            } else {
              onShowToast(`Tax declaration saved under ${regime}`);
            }
          }}
        >
          Save Declaration
        </button>
      </div>
      <div className="two-col-grid">
        <div className="hrms-card">
          <div className="card-head"><h3>Tax Regime</h3></div>
          <label className="modal-form">
            Selected Regime
            <select value={regime} onChange={(e) => setRegime(e.target.value)}>
              <option>New Tax Regime (Default)</option>
              <option>Old Tax Regime (80C + HRA)</option>
            </select>
          </label>
          <p className="muted" style={{ marginTop: 12 }}>
            Standard Deduction of ₹ 75,000 is automatically applied under the New Tax Regime.
          </p>
        </div>
        <div className="hrms-card">
          <div className="card-head"><h3>Declared Deductions</h3></div>
          <div className="kv-grid">
            <div><span>Section 80C (EPF / ELSS)</span><strong>₹ 1,50,000</strong></div>
            <div><span>Section 80D (Health Insurance)</span><strong>₹ 25,000</strong></div>
            <div><span>HRA Exemption</span><strong>₹ 1,80,000</strong></div>
            <div><span>Estimated Monthly TDS</span><strong>₹ 12,810</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReimbursementsView({
  personaKey,
  reimbursements,
  onAddReimbursement,
  onUpdateReimbursementStatus,
}) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Travel & Meals');

  const submit = (e) => {
    e.preventDefault();
    onAddReimbursement({ title, amount: Number(amount), category });
    setTitle('');
    setAmount('');
  };

  if (personaKey === 'admin') {
    return (
      <div className="module-page">
        <div className="module-header">
          <div>
            <h2>Expense &amp; Reimbursement Approvals</h2>
            <p>Review and approve employee travel, learning, and equipment expense claims.</p>
          </div>
        </div>
        <div className="hrms-card">
          <table className="hrms-table">
            <thead>
              <tr><th>ID</th><th>Expense</th><th>Category</th><th>Date</th><th>Amount</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {reimbursements.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="admin-empty-box">No expense claims awaiting approval.</div>
                  </td>
                </tr>
              ) : (
                reimbursements.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.id}</strong></td>
                  <td>{r.title}</td>
                  <td>{r.category}</td>
                  <td>{r.date}</td>
                  <td><strong>₹ {r.amount.toLocaleString('en-IN')}</strong></td>
                  <td>
                    <span className={r.status === 'Approved' ? 'pill-green' : r.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                      {r.status}
                    </span>
                  </td>
                  <td>
                    {r.status === 'Pending' ? (
                      <div className="action-inline">
                        <button type="button" className="icon-approve" onClick={() => onUpdateReimbursementStatus(r.id, 'Approved')} title="Approve">
                          <CheckCircle2 size={16} />
                        </button>
                        <button type="button" className="icon-reject" onClick={() => onUpdateReimbursementStatus(r.id, 'Rejected')} title="Reject">
                          <XCircle size={16} />
                        </button>
                      </div>
                    ) : (
                      <span className="muted">Completed</span>
                    )}
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h2>Reimbursements &amp; Expense Claims</h2>
          <p>Submit travel, internet, or certification claims for approval.</p>
        </div>
      </div>
      <div className="two-col-grid">
        <div className="hrms-card">
          <div className="card-head"><h3>Claim History</h3></div>
          <table className="hrms-table">
            <thead>
              <tr><th>ID</th><th>Expense</th><th>Category</th><th>Amount</th><th>Status</th></tr>
            </thead>
            <tbody>
              {reimbursements.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    <div className="admin-empty-box">No expense claims submitted yet.</div>
                  </td>
                </tr>
              ) : (
                reimbursements.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.id}</strong></td>
                  <td>{r.title}</td>
                  <td>{r.category}</td>
                  <td>₹ {r.amount.toLocaleString('en-IN')}</td>
                  <td>
                    <span className={r.status === 'Approved' ? 'pill-green' : r.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                      {r.status}
                    </span>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="hrms-card">
          <div className="card-head"><h3>New Expense Claim</h3></div>
          <form className="modal-form" onSubmit={submit}>
            <label>
              Expense Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Airport Cab" required />
            </label>
            <label>
              Category
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Travel &amp; Meals</option>
                <option>Learning &amp; Development</option>
                <option>Home Office &amp; Internet</option>
              </select>
            </label>
            <label>
              Amount (₹)
              <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </label>
            <button type="submit" className="btn-primary">
              <Plus size={14} /> Submit Claim
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
