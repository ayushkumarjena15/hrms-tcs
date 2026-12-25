import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { REGIME_NAMES, computePayroll, defaultStructure, extraClaimsForOld, taxYearDates } from '../../utils/payrollTax';
import { ClaimFields, Money } from './PayrollForms';
import { rupees } from './PayrollSheets';
import { RegimeTable, SlabTable } from './RegimeComparison';

function savedFigures({ structure }, salary, declaration) {
  const { basic, hra, other, food } = structure;
  return {
    gross: basic + hra + other + food,
    basic,
    hra,
    pfBasis: 'ceiling',
    professionalTax: 0,
    perquisites: 0,
    joiningDate: '',
    ...(salary && {
      pfBasis: salary.pfBasis,
      professionalTax: salary.professionalTax,
      perquisites: salary.perquisites,
      joiningDate: salary.joiningDate || '',
    }),
    claims: declaration,
  };
}

/** Try any salary and claims. Nothing typed here is saved. */
export default function TaxCalculator({ saved, salary, declaration, taxYear, period, onUse }) {
  const [form, setForm] = useState(() => savedFigures(saved, salary, declaration));
  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));
  const setGross = (gross) => {
    const { basic, hra } = defaultStructure(gross);
    setForm((f) => ({ ...f, gross, basic, hra }));
  };
  const setClaim = (field) => (value) => setForm((f) => ({ ...f, claims: { ...f.claims, [field]: value } }));

  const result = computePayroll({
    taxYear,
    period,
    salary: {
      ...form,
      structure: { basic: form.basic, hra: form.hra, other: Math.max(0, form.gross - form.basic - form.hra), food: 0 },
    },
    declaration: form.claims,
  });
  const { new: newRegime, old: oldRegime } = result.regimes;
  const cheaper = oldRegime.total < newRegime.total ? 'old' : 'new';
  const saving = Math.abs(oldRegime.total - newRegime.total);
  const months = result.months.filter((m) => m.employed).length || 12;
  const extraClaims = extraClaimsForOld(result, form.claims.ageGroup);
  const pfInYear = result.months.reduce((t, m) => t + m.pf, 0);
  const tooMuch = form.basic + form.hra > form.gross;

  return (
    <div className="pay-form" data-untracked>
      <fieldset className="hrms-card">
        <legend>1. Salary from {taxYearDates(taxYear)}</legend>
        <p className="pay-foot">
          Your saved figures are filled in. Change anything to try it out. Nothing here is saved.{' '}
          <button type="button" className="card-link" onClick={() => setForm(savedFigures(saved, salary, declaration))}>
            <RotateCcw size={12} /> Use my saved figures
          </button>
        </p>
        <div className="pay-fields">
          <Money label="Gross salary per month" value={form.gross} onChange={setGross} />
          <Money label="Basic per month" hint={tooMuch ? 'Basic and HRA are more than the gross salary' : 'Usually 50% of gross'} value={form.basic} onChange={set('basic')} />
          <Money label="HRA per month" hint="Usually 40% of Basic" value={form.hra} onChange={set('hra')} />
          <Money label="Bonus in the year" value={form.perquisites} onChange={set('perquisites')} />
          <Money label="Income from other sources" hint="Interest, dividends" value={form.claims.otherIncome} onChange={setClaim('otherIncome')} />
          <Money label="Professional tax per month" value={form.professionalTax} onChange={set('professionalTax')} />
          <label>
            Employee PF
            <select value={form.pfBasis} onChange={(e) => set('pfBasis')(e.target.value)}>
              <option value="ceiling">12% of Basic, up to the wage ceiling</option>
              <option value="full">12% of full Basic</option>
              <option value="none">No PF</option>
            </select>
          </label>
          <label>
            Age during the year
            <select value={form.claims.ageGroup} onChange={(e) => setClaim('ageGroup')(e.target.value)}>
              <option value="below60">Below 60</option>
              <option value="senior">60 to 79</option>
              <option value="superSenior">80 or above</option>
            </select>
          </label>
          <label>
            Joined on (empty = full year)
            <input type="date" value={form.joiningDate} onChange={(e) => set('joiningDate')(e.target.value)} />
          </label>
        </div>
      </fieldset>

      <fieldset className="hrms-card">
        <legend>2. Claims (they count only in the old regime)</legend>
        <ClaimFields value={form.claims} set={setClaim} pfInYear={pfInYear} />
      </fieldset>

      <section className="hrms-card" aria-live="polite">
        <div className="pay-verdict">
          <div>
            <h3>{saving === 0 ? 'Both regimes cost the same' : `${REGIME_NAMES[cheaper]} is better for you`}</h3>
            <p>
              {saving === 0
                ? `The tax is ${rupees(newRegime.total)} for the year in both.`
                : `You pay ${rupees(saving)} less in the year, about ${rupees(saving / months)} a month.`}
              {extraClaims > 0 && ` The old regime becomes equal only with ${rupees(extraClaims)} more in claims.`}
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={() => onUse({ ...form.claims, regime: cheaper })}>
            Use {cheaper} regime in my declaration
          </button>
        </div>
        <RegimeTable result={result} />
        <div className="two-col-grid pay-slabs">
          <SlabTable regime="new" taxableIncome={newRegime.taxableIncome} ageGroup={form.claims.ageGroup} />
          <SlabTable regime="old" taxableIncome={oldRegime.taxableIncome} ageGroup={form.claims.ageGroup} />
        </div>
      </section>
    </div>
  );
}
