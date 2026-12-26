import React from 'react';
import SecureDocumentGuard from '../../components/common/SecureDocumentGuard';
import { HrmsBadgeIcon } from '../../components/layout/BrandAssets';
import { COMPANY } from '../../data/company';
import { amountInWords } from '../../utils/amountInWords';
import { sectionName } from '../../utils/payrollClaims';
import { REGIME_NAMES, TAX_MONTHS, taxYearDates, taxYearLabel } from '../../utils/payrollTax';
import { RegimeTable, SlabTable } from './RegimeComparison';

export const rupees = (value) => `${value < 0 ? '−' : ''}₹${Math.abs(Math.round(value || 0)).toLocaleString('en-IN')}`;
const plain = (value) => `${value < 0 ? '−' : ''}${Math.abs(Math.round(value || 0)).toLocaleString('en-IN')}`;
const formatDate = (iso) => (iso ? iso.split('-').reverse().join('/') : 'Not entered');

export function SheetHeader({ title, subtitle, activeCompany }) {
  const company = activeCompany || COMPANY;
  return (
    <div className="pay-sheet-head">
      <div>
        <HrmsBadgeIcon size={42} />
        <strong>{company.legalName}</strong>
      </div>
      <div>
        <h3>{title}</h3>
        <span>{subtitle}</span>
      </div>
    </div>
  );
}

export function Details({ items }) {
  return (
    <dl className="pay-details">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title }) {
  return (
    <tr className="pay-section">
      <th colSpan="5" scope="colgroup">{title}</th>
    </tr>
  );
}

/** One line of the slip with a value only in the Total column. */
function Line({ label, value, strong }) {
  return (
    <tr className={strong ? 'pay-total' : undefined}>
      <td colSpan="4">{label}</td>
      <td>{plain(value)}</td>
    </tr>
  );
}

function TdsByMonth({ months }) {
  let total = 0;
  return (
    <div className="table-scroll-wrap">
      <table className="pay-table">
        <thead><tr><th>Month</th><th>Gross</th><th>TDS</th><th>Total TDS</th></tr></thead>
        <tbody>
          {months.filter((m) => m.employed).map((m) => {
            total += m.tds;
            return (
              <tr key={m.month} className={m.projected ? 'pay-projected' : undefined}>
                <td>{m.label} <span className={m.projected ? 'pill-amber' : 'pill-green'}>{m.projected ? 'Projected' : 'To date'}</span></td>
                <td>{plain(m.gross)}</td><td>{plain(m.tds)}</td><td>{plain(total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function TaxSlipSheet({ result, employee, activeCompany, declaration, salary, taxYear, periodLabel, mobileVerified }) {
  const r = result.selected;
  const other = result.regime === 'new' ? 'old' : 'new';
  const difference = result.regimes[other].total - r.total;

  return (
    <>
      <div className="four-col-grid">
        <div className="hrms-card pay-kpi"><span>Annual gross salary</span><strong>{rupees(result.annualGross)}</strong></div>
        <div className="hrms-card pay-kpi"><span>Taxable income</span><strong>{rupees(r.taxableIncome)}</strong></div>
        <div className="hrms-card pay-kpi"><span>Tax for the year</span><strong>{rupees(r.total)}</strong></div>
        <div className="hrms-card pay-kpi"><span>TDS in {periodLabel}</span><strong>{rupees(result.current.tds)}</strong></div>
      </div>

      <SecureDocumentGuard title={`${periodLabel} Tax Slip`} employeeName={employee.name} employeeId={employee.id} mobileVerified={mobileVerified}>
        <div className="pay-sheet">
          <SheetHeader title="Tax Slip" subtitle="Income Tax Computation Statement" activeCompany={activeCompany} />
          <Details
            items={[
              ['Employee code', employee.id],
              ['PAN', declaration.pan || employee.pan || 'Not entered'],
              ['Employee name', employee.name],
              ['Date of joining', formatDate(salary.joiningDate)],
              ['Tax regime', REGIME_NAMES[result.regime]],
              ['Tax year', taxYearDates(taxYear)],
              ['Designation', employee.designation],
              ['Period', periodLabel],
            ]}
          />

          <div className="table-scroll-wrap">
            <table className="pay-table">
              <thead>
                <tr>
                  <th>Heads of income</th>
                  <th>Monthly (A)</th>
                  <th>Actual to date (B)</th>
                  <th>Projected (C)</th>
                  <th>Total (B+C)</th>
                </tr>
              </thead>
              <tbody>
                <Section title="Income from salary" />
                {result.heads.map((h) => (
                  <tr key={h.key}>
                    <td>{h.label}</td>
                    <td>{plain(h.monthly)}</td>
                    <td>{plain(h.ytd)}</td>
                    <td>{plain(h.projected)}</td>
                    <td>{plain(h.total)}</td>
                  </tr>
                ))}
                <Line label="Salary from this employer" value={result.ownGross} />
                <Line
                  label={`Salary from previous employer${result.previousGross && declaration.previousEmployer?.name ? ` (${declaration.previousEmployer.name})` : ''}`}
                  value={result.previousGross}
                />
                <Line label="Perquisites" value={result.perquisites} />
                {result.employerNps > 0 && <Line label="Employer NPS contribution" value={result.employerNps} />}
                <Line label="Total annual gross salary" value={result.annualGross} strong />

                <Section title="Less: tax-free allowances" />
                {r.exemptRows.map((e) => (
                  <Line key={e.label} label={e.section ? `${e.label} (${sectionName(e.section, taxYear)})` : e.label} value={e.amount} />
                ))}
                <Line label="Total exemptions" value={r.exemptions} strong />

                <Section title={`Less: deductions from salary (${sectionName('16', taxYear)})`} />
                <Line label="Standard deduction" value={r.standardDeduction} />
                <Line label="Professional tax" value={r.ownPt} />
                <Line label="Professional tax deducted by previous employer" value={r.previousPt} />
                <Line label="Total deductions" value={r.sec16} strong />
                <Line label="Net salary income" value={r.netSalary} strong />

                <Section title="Add or less: other income" />
                <Line label="Income from other sources" value={r.otherIncome} />
                <Line label="Income or loss from house property" value={r.houseProperty} />
                <Line label="Gross total income" value={r.grossTotal} strong />

                <Section title="Less: savings, insurance and other claims" />
                {r.viaRows.map((v) => <Line key={v.label} label={`${v.label} (${sectionName(v.code, taxYear)})`} value={v.allowed} />)}
                <Line label="Total of these deductions" value={r.viaTotal} strong />
                <Line label="Total taxable income (nearest ₹10)" value={r.taxableIncome} strong />

                <Section title="Tax" />
                <Line label="Tax on total income" value={r.tax} />
                <Line label={`Less: rebate (${sectionName('87A', taxYear)}) and marginal relief`} value={r.rebate} />
                <Line label="Surcharge" value={r.surcharge} />
                <Line label="Health and education cess at 4%" value={r.cess} />
                <Line label="Total tax payable (nearest ₹10)" value={r.total} strong />
                <Line label={`TDS to ${periodLabel}`} value={result.tdsTillDate} />
                <Line label="TDS by previous employer" value={result.previousTds} />
                <Line label={result.netTax < 0 ? 'Excess tax deducted' : 'Net tax still payable'} value={Math.abs(result.netTax)} strong />
                <Line label={`TDS in ${periodLabel} (included above)`} value={result.current.tds} />
                <Line label="Remaining months" value={result.remainingMonths} />
                <Line label="Tax per remaining month" value={result.taxPerMonth} strong />
              </tbody>
            </table>
          </div>

          <SlabTable regime={result.regime} taxableIncome={r.taxableIncome} ageGroup={declaration.ageGroup} />
          <h4>New and old regime compared</h4>
          <RegimeTable result={result} taxYear={taxYear} />

          <h4>Tax taken month by month</h4>
          <TdsByMonth months={result.months} />

          {result.regime === 'old' && result.hraRows.length > 0 && (
            <>
              <h4>HRA exemption</h4>
              <div className="table-scroll-wrap">
                <table className="pay-table">
                  <thead>
                    <tr>
                      <th>Month</th><th>Rent paid</th><th>HRA received</th><th>Basic</th>
                      <th>{result.hraRows[0].metro ? '50%' : '40%'} of Basic</th><th>Rent less 10% of Basic</th><th>Exempt (lowest)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.hraRows.map((h) => (
                      <tr key={h.month}>
                        <td>{h.label}</td><td>{plain(h.rent)}</td><td>{plain(h.hra)}</td><td>{plain(h.basic)}</td>
                        <td>{plain(h.cityLimit)}</td><td>{plain(h.rentLimit)}</td><td>{plain(h.exempt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {r.viaRows.length > 0 && (
            <>
              <h4>Claims and their limits</h4>
              <div className="table-scroll-wrap">
                <table className="pay-table pay-table-text">
                  <thead><tr><th>Section</th><th>Description</th><th>Declared</th><th>Counted</th></tr></thead>
                  <tbody>
                    {r.viaRows.map((v) => (
                      <tr key={v.label}><td>{sectionName(v.code, taxYear)}</td><td>{v.label}</td><td>{plain(v.amount)}</td><td>{plain(v.allowed)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </SecureDocumentGuard>

      <p className="pay-foot">
        {result.proofStage && result.regime === 'old' && 'From January, only claims with an approved proof are counted. '}
        {difference < 0
          ? `The ${other} regime would cost ${rupees(-difference)} less for the year. `
          : `The ${result.regime} regime is ${difference === 0 ? 'equal to' : 'cheaper than'} the ${other} regime with the saved details. `}
        {result.calculatedTdsMonths > 0 &&
          `TDS for ${result.calculatedTdsMonths} month(s) to date is calculated because HR has not entered the amount deducted.`}
      </p>
    </>
  );
}

/** One month's tax and net pay in both regimes. */
function RegimeMonth({ result }) {
  return (
    <div className="table-scroll-wrap">
      <table className="pay-table pay-compare">
        <thead><tr><th>This month in</th><th>Income tax (TDS)</th><th>Net pay</th></tr></thead>
        <tbody>
          {['new', 'old'].map((key) => {
            const month = result.monthsByRegime[key].find((m) => m.month === result.current.month);
            return (
              <tr key={key} className={key === result.regime ? 'pay-total' : undefined}>
                <td>{REGIME_NAMES[key]}{key === result.regime && ' (yours)'}</td>
                <td>{rupees(month.tds)}</td>
                <td>{rupees(month.net)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Every payslip of the year with its tax and net pay in the new and the old regime. */
export function TransactionsSheet({ result, employee, activeCompany, taxYear, mobileVerified, onOpenMonth }) {
  const { new: newMonths, old: oldMonths } = result.monthsByRegime;
  const total = (months, key) => months.reduce((t, m) => t + m[key], 0);
  const cells = (now, before) => [now.gross, now.pf, now.professionalTax, now.tds, now.net, before.tds, before.net];
  const totals = Object.fromEntries(['gross', 'pf', 'professionalTax', 'tds', 'net'].map((key) => [key, total(newMonths, key)]));
  const saving = result.regimes.old.total - result.regimes.new.total;

  return (
    <SecureDocumentGuard title={`${taxYearLabel(taxYear)} Payslip Transactions`} employeeName={employee.name} employeeId={employee.id} mobileVerified={mobileVerified}>
      <div className="pay-sheet">
        <SheetHeader title="Payslip transactions" subtitle={taxYearDates(taxYear)} activeCompany={activeCompany} />
        <div className="table-scroll-wrap">
          <table className="pay-table">
            <thead>
              <tr>
                <th rowSpan="2">Month</th>
                <th rowSpan="2">Gross</th>
                <th rowSpan="2">PF</th>
                <th rowSpan="2">Prof. tax</th>
                <th colSpan="2" scope="colgroup">New regime{result.regime === 'new' && ' (yours)'}</th>
                <th colSpan="2" scope="colgroup">Old regime{result.regime === 'old' && ' (yours)'}</th>
              </tr>
              <tr><th>TDS</th><th>Net pay</th><th>TDS</th><th>Net pay</th></tr>
            </thead>
            <tbody>
              {TAX_MONTHS.map((month, i) => {
                const now = newMonths[i];
                return (
                  <tr key={month} className={now.projected ? 'pay-projected' : undefined}>
                    <td>
                      {now.employed ? (
                        <button type="button" className="card-link" onClick={() => onOpenMonth(month)}>{now.label}</button>
                      ) : (
                        now.label
                      )}{' '}
                      <span className={!now.employed ? 'pill-muted' : now.projected ? 'pill-amber' : 'pill-green'}>
                        {!now.employed ? 'Not joined' : now.projected ? 'Projected' : 'To date'}
                      </span>
                    </td>
                    {cells(now, oldMonths[i]).map((value, k) => <td key={k}>{now.employed ? plain(value) : '—'}</td>)}
                  </tr>
                );
              })}
              <tr className="pay-total">
                <td>Total for the year</td>
                {cells(totals, { tds: total(oldMonths, 'tds'), net: total(oldMonths, 'net') }).map((value, k) => <td key={k}>{plain(value)}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="pay-foot">
          {saving === 0
            ? 'Both regimes cost the same for the year.'
            : `The ${saving > 0 ? 'new' : 'old'} regime takes ${rupees(Math.abs(saving))} less tax in the year.`}{' '}
          Press a month to open its payslip.
        </p>
      </div>
    </SecureDocumentGuard>
  );
}

/** Earnings or deductions of the month, with the total since April. rows: [label, month, year to date] */
function SlipTable({ title, rows, total }) {
  const line = ([label, month, year], className) => (
    <tr key={label} className={className}><td>{label}</td><td>{rupees(month)}</td><td>{rupees(year)}</td></tr>
  );
  return (
    <div className="table-scroll-wrap">
      <table className="pay-table">
        <thead><tr><th>{title}</th><th>Month</th><th>Since April</th></tr></thead>
        <tbody>
          {rows.map((row) => line(row))}
          {line(total, 'pay-total')}
        </tbody>
      </table>
    </div>
  );
}

export function PayslipSheet({ result, employee, activeCompany, declaration, salary, taxYear, periodLabel, mobileVerified }) {
  const m = result.current;
  if (!m.employed) return <div className="admin-empty-box">No payslip: {employee.name} joined after {periodLabel}.</div>;
  const toDate = result.months.slice(0, result.months.indexOf(m) + 1);
  const year = (pick) => toDate.reduce((t, x) => t + pick(x), 0);
  const row = (label, pick) => [label, pick(m), year(pick)];
  const bank = [employee.bankName, employee.bankEnding && `ending ${employee.bankEnding}`].filter(Boolean).join(', ');
  return (
    <SecureDocumentGuard title={`${periodLabel} Payslip`} employeeName={employee.name} employeeId={employee.id} mobileVerified={mobileVerified}>
      <div className="pay-sheet">
        <SheetHeader title={m.projected ? 'Projected payslip' : 'Payslip'} subtitle={periodLabel} activeCompany={activeCompany} />
        <Details
          items={[
            ['Employee code', employee.id],
            ['Employee name', employee.name],
            ['Designation', employee.designation],
            ['Department', employee.department],
            ['Location', employee.location || 'Not entered'],
            ['Date of joining', formatDate(salary.joiningDate)],
            ['PAN', declaration.pan || employee.pan || 'Not entered'],
            ['UAN', employee.uan || 'Not entered'],
            ['Bank', bank || 'Not entered'],
            ['Days paid / unpaid', `${m.paidDays} / ${m.unpaidDays}`],
            ['Tax regime', REGIME_NAMES[result.regime]],
            ['Tax year', taxYearLabel(taxYear)],
          ]}
        />
        <div className="pay-slip-tables">
          <SlipTable title="Earnings" rows={result.heads.map((h) => row(h.label, (x) => x[h.key]))} total={row('Gross pay', (x) => x.gross)} />
          <SlipTable
            title="Deductions"
            rows={[
              row('Provident Fund (your share)', (x) => x.pf),
              row('Professional tax', (x) => x.professionalTax),
              row('Income tax (TDS)', (x) => x.tds),
            ]}
            total={row('Total deductions', (x) => x.gross - x.net)}
          />
        </div>
        <div className="ps-net-banner">
          <span>Net pay<small>{amountInWords(m.net)}</small></span>
          <strong>{rupees(m.net)}</strong>
        </div>
        {(m.pf > 0 || m.employerNps > 0) && (
          <p className="pay-foot">
            Your employer also pays{m.pf > 0 && ` ${rupees(m.pf)} into your provident fund`}
            {m.pf > 0 && m.employerNps > 0 && ' and'}
            {m.employerNps > 0 && ` ${rupees(m.employerNps)} into your NPS`}. It is not part of the gross pay above.
          </p>
        )}
        <RegimeMonth result={result} />
      </div>
    </SecureDocumentGuard>
  );
}

export function YearSheet({ result, employee, activeCompany, declaration, taxYear, mobileVerified }) {
  const columns = [
    ...result.heads.map((h) => [h.key, h.label]),
    ['gross', 'Gross'], ['pf', 'PF'], ['professionalTax', 'Prof. tax'], ['tds', 'TDS'], ['net', 'Net pay'],
  ];
  const previous = declaration.previousEmployer || {};
  const showPrevious = result.previousGross > 0 || result.previousTds > 0;
  const total = (key) => result.months.reduce((t, m) => t + m[key], 0);
  const previousValues = { gross: result.previousGross, pf: previous.pf, professionalTax: previous.professionalTax, tds: result.previousTds };

  return (
    <SecureDocumentGuard title={`${taxYearLabel(taxYear)} Earnings`} employeeName={employee.name} employeeId={employee.id} mobileVerified={mobileVerified}>
      <div className="pay-sheet">
        <SheetHeader title="Yearly earnings" subtitle={taxYearDates(taxYear)} activeCompany={activeCompany} />
        <div className="table-scroll-wrap">
          <table className="pay-table">
            <thead><tr><th>Month</th>{columns.map(([key, label]) => <th key={key}>{label}</th>)}</tr></thead>
            <tbody>
              {showPrevious && (
                <tr className="pay-previous">
                  <td>{previous.name || 'Previous employer'} <span className="pill-purple">Previous</span></td>
                  {columns.map(([key]) => <td key={key}>{previousValues[key] == null ? '—' : plain(previousValues[key])}</td>)}
                </tr>
              )}
              {result.months.map((m) => (
                <tr key={m.month} className={m.projected ? 'pay-projected' : undefined}>
                  <td>
                    {m.label}{' '}
                    <span className={!m.employed ? 'pill-muted' : m.projected ? 'pill-amber' : 'pill-green'}>
                      {!m.employed ? 'Not joined' : m.projected ? 'Projected' : 'To date'}
                    </span>
                  </td>
                  {columns.map(([key]) => <td key={key}>{m.employed ? plain(m[key]) : '—'}</td>)}
                </tr>
              ))}
              <tr className="pay-total">
                <td>Total for the year</td>
                {columns.map(([key]) => (
                  <td key={key}>{plain(total(key) + (showPrevious && key !== 'net' ? Number(previousValues[key] || 0) : 0))}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        {showPrevious && <p className="pay-foot">Net pay is for this employer only.</p>}
      </div>
    </SecureDocumentGuard>
  );
}
