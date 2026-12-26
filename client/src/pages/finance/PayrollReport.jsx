import React, { useEffect, useMemo, useState } from 'react';
import { hrmsApi } from '../../api/hrmsApi';
import { computePayroll } from '../../utils/payrollTax';
import { CLAIMS, LANDLORD_PAN_ABOVE, PROOFS_FROM, claimForYear, proofFor } from '../../utils/payrollClaims';
import { Bars, Columns } from './PayBars';
import { rupees } from '../../utils/money';

const NAMES_SHOWN = 6;
const count = (value) => value.toLocaleString('en-IN');
const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

/** One employee with the pay of the year and what is open. */
function readEmployee(e, taxYear, period) {
  const declaration = e.declaration || {};
  const result = computePayroll({
    taxYear,
    period,
    salaryMonthly: e.salaryMonthly,
    salary: { ...e.salary, joiningDate: e.salary?.joiningDate || e.joiningDate },
    declaration,
    proofs: e.proofs,
  });
  const claims = result.regime === 'old' && taxYear >= PROOFS_FROM ? CLAIMS.filter((c) => claimForYear(declaration, c.key) > 0) : [];
  const index = result.months.findIndex((m) => m.month === period);
  const [before, now] = [result.months[index - 1], result.months[index]];
  return {
    ...e,
    result,
    now,
    isOld: result.regime === 'old',
    openClaims: claims.filter((c) => proofFor(e.proofs, c.key)?.status !== 'Approved').length,
    waiting: claims.filter((c) => proofFor(e.proofs, c.key)?.status === 'Pending').length,
    landlordPanMissing: result.regime === 'old' && claimForYear(declaration, 'monthlyRent') > LANDLORD_PAN_ABOVE && !declaration.hasLandlordPan,
    netChanged: Boolean(before?.net > 0 && Math.abs(now.net / before.net - 1) > 0.1),
  };
}

/** The payroll of the whole company for HR: cost, declarations, proofs, and what to check before the next run. */
export default function PayrollReport({ taxYear, period, periodLabel, onOpenEmployee }) {
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState('');
  const [department, setDepartment] = useState('');

  useEffect(() => {
    let ignore = false;
    setLoaded(null);
    setError('');
    hrmsApi
      .getPayrollReport(taxYear)
      .then((employees) => !ignore && setLoaded(employees))
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [taxYear]);

  const everyone = useMemo(
    () => (loaded || []).map((e) => readEmployee(e, taxYear, period)).filter((e) => e.now.employed),
    [loaded, taxYear, period]
  );

  if (error) return <div className="admin-empty-box">{error}</div>;
  if (!loaded) return <div className="admin-empty-box">Loading the payroll report...</div>;

  const departments = [...new Set(everyone.map((e) => e.department))].sort();
  const people = department ? everyone.filter((e) => e.department === department) : everyone;
  const cost = (list) => sum(list, (e) => e.now.gross);
  const declared = people.filter((e) => e.declaration);
  const old = people.filter((e) => e.isOld);
  const proofsDone = old.filter((e) => e.openClaims === 0);
  const part = (list, whole) => (whole.length ? `${Math.round((list.length / whole.length) * 100)}%` : '0%');

  const checks = [
    ['Proofs waiting for your decision', people.filter((e) => e.waiting), 'proofs', 'HR Admin'],
    ['Salary not set', people.filter((e) => !e.salary), 'salary', 'HR Admin'],
    ['Tax declaration not saved', people.filter((e) => !e.declaration), 'declaration', 'Employee'],
    ['PAN missing', people.filter((e) => !e.hasPan), 'declaration', 'Employee'],
    ['Landlord PAN missing, rent over ₹1,00,000 a year', people.filter((e) => e.landlordPanMissing), 'declaration', 'Employee'],
    ['Old regime with claims not approved', people.filter((e) => e.openClaims), 'proofs', 'Employee'],
    ['Net pay changed by more than 10% from last month', people.filter((e) => e.netChanged), 'payslip', 'HR Admin'],
  ].filter(([, list]) => list.length > 0);

  return (
    <>
      <div className="hrms-card pay-filters">
        <label>
          Department
          <select value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">All departments</option>
            {departments.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
      </div>

      <div className="four-col-grid">
        <div className="hrms-card pay-kpi"><span>Employees, {periodLabel}</span><strong>{count(people.length)}</strong></div>
        <div className="hrms-card pay-kpi"><span>Gross salaries, {periodLabel}</span><strong>{rupees(cost(people))}</strong></div>
        <div className="hrms-card pay-kpi"><span>Tax declaration saved</span><strong>{part(declared, people)}</strong></div>
        <div className="hrms-card pay-kpi"><span>Tax to deposit (TDS)</span><strong>{rupees(sum(people, (e) => e.now.tds))}</strong></div>
      </div>

      <section className="hrms-card">
        <h3>Check before the next payroll</h3>
        {checks.length === 0 ? <p className="pay-foot">Nothing to check.</p> : (
          <div className="table-scroll-wrap">
            <table className="pay-table pay-table-words">
              <thead><tr><th>What</th><th>People</th><th>Who acts</th><th>Open</th></tr></thead>
              <tbody>
                {checks.map(([label, list, tab, owner]) => (
                  <tr key={label}>
                    <td><strong>{label}</strong></td>
                    <td>{count(list.length)}</td>
                    <td>{owner}</td>
                    <td className="pay-names">
                      {list.slice(0, NAMES_SHOWN).map((e) => <button key={e.id} type="button" className="card-link" onClick={() => onOpenEmployee(e.id, tab)}>{e.name}</button>)}
                      {list.length > NAMES_SHOWN && <span>and {count(list.length - NAMES_SHOWN)} more</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="two-col-grid">
        <section className="hrms-card">
          <h3>Gross salaries each month</h3>
          <Columns
            label="Gross salaries each month"
            items={(people[0]?.result.months || []).map((m, i) => ({
              label: m.label, short: m.label.slice(0, 3), planned: m.projected, value: sum(people, (e) => e.result.months[i].gross),
            }))}
          />
          <p className="pay-foot">Only people who work here now are counted. Outlined months are planned.</p>
        </section>
        <section className="hrms-card">
          <h3>Tax proofs</h3>
          <Bars format={count} rows={[['Employees', people.length], ['Declaration saved', declared.length], ['Old regime', old.length], ['All claims approved', proofsDone.length, true]]} />
          <p className="pay-foot">Only people in the old regime need proofs.</p>
        </section>
      </div>

      <section className="hrms-card">
        <h3>Departments</h3>
        <div className="table-scroll-wrap">
          <table className="pay-table">
            <thead><tr><th>Department</th><th>Employees</th><th>Gross salaries</th><th>Average</th><th>Declaration saved</th><th>Old regime</th><th>All claims approved</th></tr></thead>
            <tbody>
              {departments.filter((d) => !department || d === department)
                .map((d) => [d, everyone.filter((e) => e.department === d)])
                .sort((a, b) => cost(b[1]) - cost(a[1]))
                .map(([d, list]) => (
                  <tr key={d}>
                    <td>{d}</td>
                    <td>{count(list.length)}</td>
                    <td>{rupees(cost(list))}</td>
                    <td>{rupees(cost(list) / list.length)}</td>
                    <td>{part(list.filter((e) => e.declaration), list)}</td>
                    <td>{count(list.filter((e) => e.isOld).length)}</td>
                    <td>{count(list.filter((e) => e.isOld && !e.openClaims).length)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
