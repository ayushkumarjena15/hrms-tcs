import React from 'react';
import { EARNING_HEADS, RENT_CITIES, taxYearLabel } from '../../utils/payrollTax';
import { rupees } from './PayrollSheets';

const toInput = (value) => (value === 0 || value == null ? '' : value);
const fromInput = (text) => (text === '' ? 0 : Number(text));

export function Money({ label, hint, value, onChange }) {
  return (
    <label>
      {label}
      <input type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={toInput(value)} onChange={(e) => onChange(fromInput(e.target.value))} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

function Choice({ name, checked, onSelect, title, children }) {
  return (
    <label className={`pay-choice ${checked ? 'selected' : ''}`}>
      <input type="radio" name={name} checked={checked} onChange={onSelect} />
      <span>
        <strong>{title}</strong>
        {children}
      </span>
    </label>
  );
}

/** Yearly claims that lower the tax in the old regime. */
export function ClaimFields({ value, set, pfInYear }) {
  return (
    <div className="pay-fields">
      <Money label="Rent paid per month" value={value.monthlyRent} onChange={set('monthlyRent')} />
      <label>
        City of rented home
        <select value={value.rentCity} onChange={(e) => set('rentCity')(e.target.value)}>
          {RENT_CITIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <Money label="80C investments (without PF)" hint={`PF of ${rupees(pfInYear)} is added for you. Limit ₹1,50,000`} value={value.sec80C} onChange={set('sec80C')} />
      <Money label="80CCD(1B) own NPS" hint="Limit ₹50,000" value={value.nps} onChange={set('nps')} />
      <Money label="80D health insurance: self and family" hint={`Limit ${value.ageGroup === 'below60' ? '₹25,000' : '₹50,000'}`} value={value.healthSelf} onChange={set('healthSelf')} />
      <Money label="80D health insurance: parents" hint={`Limit ${value.parentsSenior ? '₹50,000' : '₹25,000'}`} value={value.healthParents} onChange={set('healthParents')} />
      <Money label="Home loan interest (own home)" hint="Limit ₹2,00,000" value={value.homeLoanInterest} onChange={set('homeLoanInterest')} />
      <Money label="80E education loan interest" value={value.educationLoan} onChange={set('educationLoan')} />
      <label className="pay-check">
        <input type="checkbox" checked={value.parentsSenior} onChange={(e) => set('parentsSenior')(e.target.checked)} />
        My parents are 60 or older
      </label>
    </div>
  );
}

export function DeclarationForm({ value, onChange, result, taxYear, actions, onSubmit }) {
  const set = (field) => (next) => onChange({ ...value, [field]: next });
  const setPrevious = (field) => (next) =>
    onChange({ ...value, previousEmployer: { ...value.previousEmployer, [field]: next } });
  const previous = value.previousEmployer || {};
  const { new: newRegime, old: oldRegime } = result.regimes;
  const isOld = value.regime === 'old';
  const cheaper = newRegime.total === oldRegime.total ? null : newRegime.total < oldRegime.total ? 'new' : 'old';
  const pfInYear = result.months.reduce((t, m) => t + m.pf, 0) + (value.hasPreviousEmployer ? Number(previous.pf || 0) : 0);

  return (
    <form className="pay-form" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <fieldset className="hrms-card">
        <legend>1. Which tax regime do you want for {taxYearLabel(taxYear)}?</legend>
        <div className="pay-choices">
          <Choice name="regime" checked={!isOld} onSelect={() => set('regime')('new')} title="New regime">
            <b>{rupees(newRegime.total)} tax {cheaper === 'new' && <em className="pill-green">Lower tax</em>}</b>
            <small>₹75,000 standard deduction. No HRA, 80C or home loan claims.</small>
          </Choice>
          <Choice name="regime" checked={isOld} onSelect={() => set('regime')('old')} title="Old regime">
            <b>{rupees(oldRegime.total)} tax {cheaper === 'old' && <em className="pill-green">Lower tax</em>}</b>
            <small>₹50,000 standard deduction, plus the claims you enter in step 4.</small>
          </Choice>
        </div>
      </fieldset>

      <fieldset className="hrms-card">
        <legend>2. Did you work for another employer between 1 April {taxYear} and joining here?</legend>
        <div className="pay-choices">
          <Choice name="previous" checked={!value.hasPreviousEmployer} onSelect={() => set('hasPreviousEmployer')(false)} title="No" />
          <Choice name="previous" checked={value.hasPreviousEmployer} onSelect={() => set('hasPreviousEmployer')(true)} title="Yes, add my earlier earnings" />
        </div>
        {value.hasPreviousEmployer && (
          <div className="pay-fields">
            <label>
              Previous employer name
              <input type="text" maxLength={120} value={previous.name || ''} onChange={(e) => setPrevious('name')(e.target.value)} required />
            </label>
            <Money label="Gross salary earned" hint={`Only from 1 April ${taxYear}`} value={previous.gross} onChange={setPrevious('gross')} />
            <Money label="Income tax (TDS) deducted" value={previous.tds} onChange={setPrevious('tds')} />
            <Money label="Employee PF deducted" value={previous.pf} onChange={setPrevious('pf')} />
            <Money label="Professional tax deducted" value={previous.professionalTax} onChange={setPrevious('professionalTax')} />
            <Money label="Exemptions allowed (HRA etc.)" hint="Used in the old regime only" value={previous.exemptions} onChange={setPrevious('exemptions')} />
          </div>
        )}
      </fieldset>

      <fieldset className="hrms-card">
        <legend>3. Your details and other income</legend>
        <div className="pay-fields">
          <label>
            PAN
            <input
              type="text"
              maxLength={10}
              pattern="[A-Z]{5}[0-9]{4}[A-Z]"
              title="Format: ABCDE1234F"
              placeholder="ABCDE1234F"
              value={value.pan}
              onChange={(e) => set('pan')(e.target.value.toUpperCase())}
            />
          </label>
          <label>
            Age during the year
            <select value={value.ageGroup} onChange={(e) => set('ageGroup')(e.target.value)}>
              <option value="below60">Below 60</option>
              <option value="senior">60 to 79</option>
              <option value="superSenior">80 or above</option>
            </select>
          </label>
          <Money label="Income from other sources" hint="Interest, dividends. Counts in both regimes" value={value.otherIncome} onChange={set('otherIncome')} />
        </div>
      </fieldset>

      <fieldset className="hrms-card">
        <legend>4. Old regime claims</legend>
        <p className="pay-foot">
          {isOld ? 'Yearly amounts, except rent.' : 'Not used in the new regime. Fill these in to compare the two regimes.'}
        </p>
        <ClaimFields value={value} set={set} pfInYear={pfInYear} />
      </fieldset>
      <div className="pay-actions">
        <span>TDS for the rest of the year: <strong>{rupees(result.taxPerMonth)} per month</strong></span>
        {actions}
      </div>
    </form>
  );
}

export function SalaryForm({ value, onChange, result, actions, onSubmit }) {
  const set = (field) => (next) => onChange({ ...value, [field]: next });
  const setHead = (key) => (next) => onChange({ ...value, structure: { ...value.structure, [key]: next } });
  const setMonth = (month, key, text) => {
    const row = { ...value.months[month] };
    if (text === '') delete row[key];
    else row[key] = Number(text);
    onChange({ ...value, months: { ...value.months, [month]: row } });
  };
  const gross = EARNING_HEADS.reduce((t, h) => t + Number(value.structure[h.key] || 0), 0);
  const columns = [...EARNING_HEADS.map((h) => [h.key, h.label]), ['tds', 'TDS deducted']];

  return (
    <form className="pay-form" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <fieldset className="hrms-card">
        <legend>Standard monthly salary: {rupees(gross)}</legend>
        <div className="pay-fields">
          {EARNING_HEADS.map((h) => (
            <Money key={h.key} label={h.label} value={value.structure[h.key]} onChange={setHead(h.key)} />
          ))}
          <label>
            Date of joining
            <input type="date" value={value.joiningDate} onChange={(e) => set('joiningDate')(e.target.value)} />
            <small>Months before joining are left out.</small>
          </label>
          <label>
            Employee PF (12% of Basic)
            <select value={value.pfBasis} onChange={(e) => set('pfBasis')(e.target.value)}>
              <option value="ceiling">Up to the wage ceiling</option>
              <option value="full">On full Basic</option>
              <option value="none">No PF</option>
            </select>
            <small>Ceiling: ₹15,000, then ₹25,000 from 17 September 2026.</small>
          </label>
          <Money label="Professional tax per month" hint="Depends on the state" value={value.professionalTax} onChange={set('professionalTax')} />
          <Money label="Perquisites for the year" value={value.perquisites} onChange={set('perquisites')} />
        </div>
      </fieldset>

      <fieldset className="hrms-card">
        <legend>Actual earnings, April to March</legend>
        <p className="pay-foot">Fill in only what differs from the standard salary, such as unpaid leave or arrears. Grey figures are used where a box is empty.</p>
        <div className="table-scroll-wrap">
          <table className="pay-table pay-entry">
            <thead><tr><th>Month</th>{columns.map(([key, label]) => <th key={key}>{label}</th>)}</tr></thead>
            <tbody>
              {result.months.map((m) => (
                <tr key={m.month}>
                  <td>{m.label}</td>
                  {columns.map(([key, label]) => (
                    <td key={key}>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        aria-label={`${label}, ${m.label}`}
                        disabled={!m.employed}
                        placeholder={m.employed ? String(m[key]) : '—'}
                        value={value.months[m.month]?.[key] ?? ''}
                        onChange={(e) => setMonth(m.month, key, e.target.value)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </fieldset>
      <div className="pay-actions">
        <span>Gross for the year from this employer: <strong>{rupees(result.ownGross)}</strong></span>
        {actions}
      </div>
    </form>
  );
}
