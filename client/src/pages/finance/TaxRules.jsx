import React, { useState } from 'react';
import { childEducationLimit, taxYearLabel } from '../../utils/payrollTax';
import { sectionName } from '../../utils/payrollClaims';
import { SlabTable } from './RegimeComparison';
import { rupees } from '../../utils/money';

const CITIES_50 = (taxYear) => (taxYear >= 2026
  ? 'Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad'
  : 'Mumbai, Delhi, Kolkata and Chennai');

const allowed = (taxYear) => [
  ['PF, PPF, ELSS, life insurance, tuition fees, home loan principal', '80C', 'Up to ₹1,50,000 together', 'No'],
  ['Your own NPS', '80CCD(1B)', 'Up to ₹50,000', 'No'],
  ['Employer NPS', '80CCD(2)', 'Up to 10% of Basic', 'Up to 14% of Basic'],
  ['Health insurance', '80D', '₹25,000 for you and family, ₹25,000 for parents. ₹50,000 each from age 60', 'No'],
  ['Education loan interest', '80E', 'All of the interest', 'No'],
  ['Home loan interest, own home', '24(b)', 'Up to ₹2,00,000', 'No'],
  ['Standard deduction', '16', '₹50,000', '₹75,000'],
  ['Professional tax', '16', 'The amount paid', 'No'],
  ['House rent allowance', '10(13A)', `The lowest of: HRA received, rent less 10% of Basic, 50% of Basic in ${CITIES_50(taxYear)} (40% elsewhere)`, 'No'],
  ['Leave travel', '10(5)', 'Fares paid, up to the allowance received', 'No'],
  ['Children education allowance', '10(14)', `${rupees(childEducationLimit(taxYear))} a month per child, for two children`, 'No'],
];

const SURCHARGE = [
  ['₹50 lakh to ₹1 crore', '10%', '10%'],
  ['₹1 crore to ₹2 crore', '15%', '15%'],
  ['₹2 crore to ₹5 crore', '25%', '25%'],
  ['Over ₹5 crore', '37%', '25%'],
];

const yearSteps = (taxYear) => [
  ['April', 'Employee', 'Chooses the regime and enters planned claims. Without a choice, the new regime is used.'],
  ['Every month', 'Payroll', 'Takes an even share of the tax still due for the year.'],
  ['On joining', 'Employee', 'Adds pay and tax from the previous employer. The first month is paid from the joining date.'],
  ['By 15 January', 'Employee', 'Adds one proof for each claim.'],
  ['January', 'HR Admin', 'Approves each claim, approves less, or sends it back with a reason.'],
  ['January to March', 'Payroll', 'Works the tax out again with approved claims only.'],
  ['By 15 June', 'HR Admin', `Adds the yearly certificate, Form ${taxYear >= 2026 ? '130' : '16'}.`],
];

const OTHER = [
  ['Provident Fund', '12% of Basic from the employee and the same from the employer. The wage ceiling is ₹25,000 a month from 17 September 2026, and ₹15,000 before.'],
  ['Professional tax', 'Set by each state. HR enters the monthly amount, and a different one for February where needed.'],
  ['Days paid', 'The first month is paid from the joining date, and unpaid days entered by HR are taken off.'],
  ['ESI', '0.75% from the employee and 3.25% from the employer, for wages up to ₹21,000 a month. This portal does not work out ESI.'],
];

export default function TaxRules({ result, declaration, taxYear }) {
  const [ageGroup, setAgeGroup] = useState(declaration.ageGroup || 'below60');
  return (
    <>
      <div className="two-col-grid">
        <section className="hrms-card">
          <SlabTable regime="new" taxableIncome={result.regimes.new.taxableIncome} />
          <p className="pay-foot">No tax up to ₹12,00,000 of taxable income, which is a salary of ₹12,75,000. Just above that, the tax is never more than the income over ₹12,00,000.</p>
        </section>
        <section className="hrms-card">
          <SlabTable regime="old" taxableIncome={result.regimes.old.taxableIncome} ageGroup={ageGroup} />
          <p className="pay-foot">No tax up to ₹5,00,000 of taxable income.</p>
          <label className="pay-age">
            Age
            <select value={ageGroup} onChange={(e) => setAgeGroup(e.target.value)}>
              <option value="below60">Below 60</option>
              <option value="senior">60 to 79</option>
              <option value="superSenior">80 or above</option>
            </select>
          </label>
        </section>
      </div>

      <section className="hrms-card">
        <h3>What each regime allows in {taxYearLabel(taxYear)}</h3>
        <div className="table-scroll-wrap">
          <table className="pay-table pay-table-words">
            <thead><tr><th>Item</th><th>Law</th><th>Old regime</th><th>New regime</th></tr></thead>
            <tbody>
              {allowed(taxYear).map(([item, section, old, now]) => <tr key={item}><td><strong>{item}</strong></td><td>{sectionName(section, taxYear)}</td><td>{old}</td><td>{now}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <div className="two-col-grid">
        <section className="hrms-card">
          <h3>Surcharge and cess</h3>
          <table className="pay-table">
            <thead><tr><th>Taxable income</th><th>Old regime</th><th>New regime</th></tr></thead>
            <tbody>{SURCHARGE.map(([income, old, now]) => <tr key={income}><td>{income}</td><td>{old}</td><td>{now}</td></tr>)}</tbody>
          </table>
          <p className="pay-foot">4% health and education cess is added to tax and surcharge.</p>
        </section>
        <section className="hrms-card">
          <h3>Other payroll rules</h3>
          <dl className="pay-rules">{OTHER.map(([name, rule]) => <div key={name}><dt>{name}</dt><dd>{rule}</dd></div>)}</dl>
        </section>
      </div>

      <section className="hrms-card">
        <h3>The payroll year, step by step</h3>
        <ol className="pay-steps">
          {yearSteps(taxYear).map(([when, who, what]) => <li key={when}><strong>{when}</strong><span className="pill-muted">{who}</span><p>{what}</p></li>)}
        </ol>
      </section>
      <p className="pay-foot">Rules as of December 2026. Ask a tax adviser to confirm them before the yearly closing.</p>
    </>
  );
}
