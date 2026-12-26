import React from 'react';
import { Eye, FileCheck2 } from 'lucide-react';
import { REGIME_NAMES, taxYearLabel } from '../../utils/payrollTax';
import { CLAIMS, PROOFS_FROM, claimForYear, proofFor } from '../../utils/payrollClaims';
import { Bars, Columns, Progress } from './PayBars';
import { ProofStatus } from './ProofStatus';
import { rupees } from '../../utils/money';

/** The first page of payroll: this month's pay, the tax of the year, and what is still to do. */
export default function PayrollHome({ result, employee, declaration, proofs, taxYear, periodLabel, onOpenTab }) {
  const m = result.current;
  if (!m.employed) return <div className="admin-empty-box">{employee.name} joined after {periodLabel}.</div>;

  const isOld = result.regime === 'old';
  const open = CLAIMS.filter(
    ({ key }) => claimForYear(declaration, key) > 0 && proofFor(proofs, key)?.status !== 'Approved'
  );
  const paid = result.tdsTillDate + result.previousTds;
  const { extraTax } = result.unapproved;

  return (
    <>
      <div className="two-col-grid">
        <section className="hrms-card pay-hero">
          <span>Take-home pay, {periodLabel}</span>
          <strong>{rupees(m.net)}</strong>
          <p>{m.unpaidDays > 0 ? `Paid for ${m.paidDays} days, ${m.unpaidDays} unpaid.` : `Paid for ${m.paidDays} days.`}</p>
          <div className="pay-row">
            <button type="button" className="btn-primary" onClick={() => onOpenTab('payslip')}><Eye size={15} /> Open payslip</button>
            <button type="button" className="btn-outline" onClick={() => onOpenTab('proofs')}><FileCheck2 size={15} /> Tax proofs</button>
          </div>
        </section>
        <section className="hrms-card">
          <h3>Where the {rupees(m.gross)} went</h3>
          <Bars
            rows={[
              ['Take-home', m.net, true],
              ['Income tax (TDS)', m.tds],
              ['Provident Fund', m.pf],
              ['Professional tax', m.professionalTax],
            ]}
          />
        </section>
      </div>

      <div className="two-col-grid">
        <section className="hrms-card">
          <h3>Tax for {taxYearLabel(taxYear)}</h3>
          <p className="pay-foot">
            {rupees(paid)} of {rupees(result.selected.total)} paid, in the {REGIME_NAMES[result.regime].toLowerCase()}.
          </p>
          <Progress part={paid} whole={result.selected.total} label="Tax paid" />
          <Columns
            label="Tax taken each month"
            items={result.months.map((x) => ({ label: x.label, short: x.label.slice(0, 3), value: x.tds, planned: x.projected }))}
          />
          <p className="pay-foot">Full columns are months to date. Outlined columns are planned.</p>
        </section>
        <section className="hrms-card">
          <h3>To do</h3>
          {taxYear < PROOFS_FROM || !isOld ? (
            <p className="pay-foot">
              {isOld ? 'Nothing to do for this tax year.' : 'You are in the new regime, so no investment proofs are needed.'}
            </p>
          ) : open.length === 0 ? (
            <p className="pay-foot">Every claim is approved.</p>
          ) : (
            <>
              <p className="pay-foot">
                {open.length} {open.length === 1 ? 'claim is' : 'claims are'} not approved yet.{' '}
                {!result.proofStage && extraTax > 0 && `If they are still open in January, the tax for the year goes up by ${rupees(extraTax)}.`}
              </p>
              <ul className="pay-todo">
                {open.map(({ key, label }) => (
                  <li key={key}>
                    <span>{label}</span>
                    <strong>{rupees(claimForYear(declaration, key, result.monthsEmployed))}</strong>
                    <ProofStatus proof={proofFor(proofs, key)} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </>
  );
}
