import React, { useState } from 'react';
import {
  BriefcaseMedical,
  CalendarClock,
  CheckCircle2,
  FileSpreadsheet,
  Plane,
  Plus,
  XCircle,
} from 'lucide-react';
import DecisionNote from '../../components/common/DecisionNote';
import { isApproverRole } from '../../data/roles';

export function ReimbursementsView({
  personaKey = 'employee',
  currentEmployeeId = '',
  reimbursements = [],
  onAddReimbursement,
  onUpdateStatus,
}) {
  const isApprover = isApproverRole(personaKey) && Boolean(onUpdateStatus);
  const [showForm, setShowForm] = useState(false);
  const [showSummarySheet, setShowSummarySheet] = useState(true);
  const [catFilter, setCatFilter] = useState('All');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Travel Request'); // 'Travel Request' | 'Leave' | 'Medical Expenses'
  const [purpose, setPurpose] = useState('');
  const [travelCity, setTravelCity] = useState('');
  const [travelDates, setTravelDates] = useState('');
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
                  placeholder="e.g., Bengaluru"
                  value={travelCity}
                  onChange={(e) => setTravelCity(e.target.value)}
                />
              </label>
            )}
            <label>
              {category === 'Travel Request' ? 'Tour Dates' : 'Bill / Leave Period'}
              <input
                type="text"
                placeholder="e.g., 18 Dec - 20 Dec 2026"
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
                <th>Employee</th>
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
                  <td>{r.employeeName}</td>
                  <td><span className="pill-blue-soft">{r.category}</span></td>
                  <td>
                    <strong>{r.title}</strong>
                    <div className="muted-xs">
                      {r.travelCity && r.travelCity !== '—' ? `${r.travelCity} · ` : ''}
                      {r.travelDates || r.date}
                    </div>
                  </td>
                  <td>{r.purpose}</td>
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
                    <DecisionNote item={r} />
                  </td>
                  {isApprover && (
                    <td>
                      {r.status === 'Pending' && r.employeeId === currentEmployeeId ? (
                        <span className="muted-sm">Your own claim</span>
                      ) : r.status === 'Pending' ? (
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
