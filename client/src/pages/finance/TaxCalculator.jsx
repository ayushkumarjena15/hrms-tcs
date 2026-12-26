import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { REGIME_NAMES, computePayroll, defaultStructure, extraClaimsForOld, taxYearDates } from '../../utils/payrollTax';
import { ClaimFields, Money } from './PayrollForms';
import { Bars } from './PayBars';
import { rupees } from '../../utils/money';
import { RegimeTable, SlabTable } from './RegimeComparison';

function savedFigures({ structure }, salary, declaration) {
  const { basic, hra, other, food, lta = 0, childEdu = 0 } = structure;
  return {
    gross: basic + hra + lta + childEdu + other + food,
    basic,
    hra,
    lta,
    childEdu,
    employerNps: 0,
    professionalTaxFeb: null,
    pfBasis: 'ceiling',
    professionalTax: 0,
    perquisites: 0,
    joiningDate: '',
    ...(salary && {
      pfBasis: salary.pfBasis,
      professionalTax: salary.professionalTax,
      professionalTaxFeb: salary.professionalTaxFeb,
      perquisites: salary.perquisites,
      employerNps: salary.employerNps,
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

  const parts = form.basic + form.hra + form.lta + form.childEdu;
  const result = computePayroll({
    taxYear,
    period,
    salary: {
      ...form,
      structure: { basic: form.basic, hra: form.hra, lta: form.lta, childEdu: form.childEdu, other: Math.max(0, form.gross - parts), food: 0 },
    },
    declaration: form.claims,
  });
  const { new: newRegime, old: oldRegime } = result.regimes;
  const cheaper = oldRegime.total < newRegime.total ? 'old' : 'new';
  const saving = Math.abs(oldRegime.total - newRegime.total);
  const months = result.months.filter((m) => m.employed).length || 12;
  const extraClaims = extraClaimsForOld(result, form.claims.ageGroup);
  const pfInYear = result.months.reduce((t, m) => t + m.pf, 0);
  const tooMuch = parts > form.gross;
  const claimed = oldRegime.exemptions + oldRegime.ownPt + oldRegime.previousPt + oldRegime.viaTotal - oldRegime.houseProperty;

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
          <Money label="Basic per month" hint={tooMuch ? 'Basic, HRA and allowances are more than the gross salary' : 'Usually 50% of gross'} value={form.basic} onChange={set('basic')} />
          <Money label="HRA per month" hint="Usually 40% of Basic" value={form.hra} onChange={set('hra')} />
          <Money label="Leave travel allowance per month" value={form.lta} onChange={set('lta')} />
          <Money label="Children education allowance per month" value={form.childEdu} onChange={set('childEdu')} />
          <Money label="Employer NPS per month" hint="On top of the gross salary" value={form.employerNps} onChange={set('employerNps')} />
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
        <ClaimFields value={form.claims} set={setClaim} pfInYear={pfInYear} taxYear={taxYear} />
      </fieldset>

      <section className="hrms-card" aria-live="polite">
        <div className="pay-verdict">
          <div>
            <h3>{saving === 0 ? 'Both regimes cost the same' : `${REGIME_NAMES[cheaper]} is better for you`}</h3>
            <p>
              {saving === 0
                ? `The tax is ${rupees(newRegime.total)} for the year in both.`
                : `You pay ${rupees(saving)} less in the year, about ${rupees(saving / months)} a month.`}
              {extraClaims > 0
                ? ` The old regime catches up when your claims reach about ${rupees(claimed + extraClaims)}. Yours are ${rupees(claimed)}.`
                : saving > 0 && ` You claim ${rupees(claimed)} in the old regime.`}
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={() => onUse({ ...form.claims, regime: cheaper })}>
            Use {cheaper} regime in my declaration
          </button>
        </div>
        <Bars rows={[['New regime', newRegime.total, cheaper === 'new'], ['Old regime', oldRegime.total, cheaper === 'old']]} />
        <RegimeTable result={result} taxYear={taxYear} />
        <div className="two-col-grid pay-slabs">
          <SlabTable regime="new" taxableIncome={newRegime.taxableIncome} ageGroup={form.claims.ageGroup} />
          <SlabTable regime="old" taxableIncome={oldRegime.taxableIncome} ageGroup={form.claims.ageGroup} />
        </div>
      </section>
    </div>
  );
}
