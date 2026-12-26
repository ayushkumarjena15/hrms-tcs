import React from 'react';
import { EARNING_HEADS, REGIME_NAMES, RENT_CITIES, childEducationLimit, taxYearLabel } from '../../utils/payrollTax';
import { LANDLORD_PAN_ABOVE, sectionName } from '../../utils/payrollClaims';
import { rupees } from '../../utils/money';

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

export function TextField({ label, hint, value, onChange, ...input }) {
  return (
    <label>
      {label}
      <input type="text" maxLength={120} value={value || ''} onChange={(e) => onChange(e.target.value)} {...input} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

const PanField = ({ onChange, ...props }) => (
  <TextField {...props} maxLength={10} pattern="[A-Z]{5}[0-9]{4}[A-Z]" title="Format: ABCDE1234F" placeholder="ABCDE1234F" onChange={(text) => onChange(text.toUpperCase())} />
);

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

const CLAIM_GROUP = 'pay-claim-group';

/**
 * Yearly claims that lower the tax in the old regime.
 * `details` also asks for the landlord and the lender, which the claims form of the tax department needs.
 */
export function ClaimFields({ value, set, pfInYear, taxYear, details = false }) {
  const isOld = value.regime === 'old';
  const section = (old) => sectionName(old, taxYear);
  const rentClaimed = isOld && value.monthlyRent > 0;
  const loanClaimed = isOld && value.homeLoanInterest > 0;
  const panNeeded = rentClaimed && value.monthlyRent * 12 > LANDLORD_PAN_ABOVE;
  return (
    <>
      <h4 className={CLAIM_GROUP}>House rent</h4>
      <div className="pay-fields">
        <Money label="Rent paid per month" value={value.monthlyRent} onChange={set('monthlyRent')} />
        <label>
          City of rented home
          <select value={value.rentCity} onChange={(e) => set('rentCity')(e.target.value)}>
            {RENT_CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {details && value.monthlyRent > 0 && (
          <>
            <TextField label="Landlord name" value={value.landlordName} onChange={set('landlordName')} required={rentClaimed} />
            <TextField label="Landlord address" maxLength={250} value={value.landlordAddress} onChange={set('landlordAddress')} required={rentClaimed} />
            <PanField label="Landlord PAN" hint={panNeeded ? 'Needed, because the rent is over ₹1,00,000 a year' : 'Needed only above ₹1,00,000 a year'} value={value.landlordPan} onChange={set('landlordPan')} required={panNeeded} />
            <label>
              Your relationship to the landlord
              <select value={value.landlordRelation || 'Not related'} onChange={(e) => set('landlordRelation')(e.target.value)}>
                {['Not related', 'Parent', 'Spouse', 'Sibling', 'Other relative'].map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
          </>
        )}
      </div>

      <h4 className={CLAIM_GROUP}>Savings: ₹1,50,000 in all ({section('80C')})</h4>
      <p className="pay-foot">Your PF of {rupees(pfInYear)} is already counted here.</p>
      <div className="pay-fields">
        <Money label="Public Provident Fund (PPF)" value={value.ppf} onChange={set('ppf')} />
        <Money label="Tax-saver mutual fund (ELSS)" value={value.elss} onChange={set('elss')} />
        <Money label="Life insurance premium" value={value.lifeInsurance} onChange={set('lifeInsurance')} />
        <Money label="Children’s tuition fees" value={value.tuitionFees} onChange={set('tuitionFees')} />
        <Money label="Home loan principal" value={value.homeLoanPrincipal} onChange={set('homeLoanPrincipal')} />
        <Money label="Other savings" hint="Such as NSC or a 5-year tax deposit" value={value.sec80C} onChange={set('sec80C')} />
        <Money label={`Your own NPS (${section('80CCD(1B)')})`} hint="Separate limit of ₹50,000" value={value.nps} onChange={set('nps')} />
      </div>

      <h4 className={CLAIM_GROUP}>Health insurance ({section('80D')})</h4>
      <div className="pay-fields">
        <Money label="You and your family" hint={`Limit ${value.ageGroup === 'below60' ? '₹25,000' : '₹50,000'}`} value={value.healthSelf} onChange={set('healthSelf')} />
        <Money label="Your parents" hint={`Limit ${value.parentsSenior ? '₹50,000' : '₹25,000'}`} value={value.healthParents} onChange={set('healthParents')} />
        <label className="pay-check">
          <input type="checkbox" checked={value.parentsSenior} onChange={(e) => set('parentsSenior')(e.target.checked)} />
          A parent is 60 or older
        </label>
      </div>

      <h4 className={CLAIM_GROUP}>Loans, travel and children</h4>
      <div className="pay-fields">
        <Money label={`Home loan interest (${section('24(b)')})`} hint="Limit ₹2,00,000, for the home you live in" value={value.homeLoanInterest} onChange={set('homeLoanInterest')} />
        {details && value.homeLoanInterest > 0 && (
          <>
            <TextField label="Home loan lender" value={value.lenderName} onChange={set('lenderName')} required={loanClaimed} />
            <PanField label="Lender PAN" value={value.lenderPan} onChange={set('lenderPan')} required={loanClaimed} />
          </>
        )}
        <Money label={`Education loan interest (${section('80E')})`} hint="No upper limit" value={value.educationLoan} onChange={set('educationLoan')} />
        <Money label="Leave travel fares" hint="Counts up to the leave travel allowance in your salary" value={value.ltaSpent} onChange={set('ltaSpent')} />
        <label>
          Children in school
          <select value={value.schoolChildren || 0} onChange={(e) => set('schoolChildren')(Number(e.target.value))}>
            <option value={0}>None</option>
            <option value={1}>1</option>
            <option value={2}>2 or more</option>
          </select>
          <small>{rupees(childEducationLimit(taxYear))} a month per child of the education allowance is tax-free</small>
        </label>
      </div>
    </>
  );
}

export function DeclarationForm({ value, onChange, result, taxYear, isOwn, actions, onSubmit }) {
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
          <PanField label="PAN" value={value.pan} onChange={set('pan')} />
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
        <ClaimFields value={value} set={set} pfInYear={pfInYear} taxYear={taxYear} details />
      </fieldset>
      {result.proofStage && isOld && <p className="pay-foot">From January, only claims with an approved proof are counted.</p>}
      <div className="pay-actions">
        <span>TDS for the rest of the year: <strong>{rupees(result.taxPerMonth)} per month</strong></span>
        {actions}
      </div>
      <p className="pay-foot">
        {isOwn
          ? 'By saving, you certify that these details are complete and correct. The date and your name are kept with it.'
          : 'The employee has to save it once more to sign it.'}
      </p>
      {value.history?.length > 0 && (
        <details className="pay-history">
          <summary>Saved {value.history.length} {value.history.length === 1 ? 'time' : 'times'}</summary>
          <ul>
            {value.history.map((h) => (
              <li key={h.at}>
                {new Date(h.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · {h.by} · {REGIME_NAMES[h.regime]}
              </li>
            ))}
          </ul>
        </details>
      )}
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
  const usesHead = ({ key, optional }) =>
    !optional || value.structure[key] > 0 || Object.values(value.months).some((row) => row[key] > 0);
  const columns = [...EARNING_HEADS.filter(usesHead).map((h) => [h.key, h.label]), ['tds', 'TDS deducted'], ['unpaidDays', 'Unpaid days']];
  const basicIsLow = gross > 0 && Number(value.structure.basic || 0) < gross / 2;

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
            <small>The first month is paid from this day.</small>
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
          <Money label="Professional tax in February" hint="Only if it is different" value={value.professionalTaxFeb} onChange={(amount) => set('professionalTaxFeb')(amount || null)} />
          <Money label="Employer NPS per month" hint="Paid on top of the salary" value={value.employerNps} onChange={set('employerNps')} />
          <Money label="Perquisites for the year" value={value.perquisites} onChange={set('perquisites')} />
        </div>
        {basicIsLow && (
          <p className="pay-foot pay-error">Basic is less than half of the salary. Under the wage rules, allowances above 50% count as wages for PF and gratuity.</p>
        )}
      </fieldset>

      <fieldset className="hrms-card">
        <legend>Actual earnings, April to March</legend>
        <p className="pay-foot">
          Fill in only what differs from the standard salary, such as arrears. For unpaid leave, enter the unpaid days and the
          pay is reduced for you. Grey figures are used where a box is empty.
        </p>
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
                        max={key === 'unpaidDays' ? 31 : undefined}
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
