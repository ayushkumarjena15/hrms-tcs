import React from 'react';
import { REGIME_NAMES, slabBreakdown } from '../../utils/payrollTax';
import { rupees } from '../../utils/money';
import { regimeSteps, slabLabel } from '../../utils/slipContent';

/** The whole tax calculation, step by step. Both regimes side by side, or `only` one of them. */
export function RegimeTable({ result, taxYear, only }) {
  const shown = only ? [only] : ['new', 'old'];
  const { new: newRegime, old: oldRegime } = result.regimes;
  const cheaper = newRegime.total === oldRegime.total ? '' : newRegime.total < oldRegime.total ? 'new' : 'old';
  return (
    <div className="table-scroll-wrap">
      <table className="pay-table pay-compare">
        <thead>
          <tr>
            <th>Step</th>
            {shown.map((key) => (
              <th key={key}>{REGIME_NAMES[key]} {!only && cheaper === key && <em className="pill-green">Lower tax</em>}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {regimeSteps(result, taxYear).map(({ label, show, strong }) => (
            <tr key={label} className={strong ? 'pay-total' : undefined}>
              <td>{label}</td>
              {shown.map((key) => <td key={key}>{show(key)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** How the taxable income is split over the slabs of one regime. */
export function SlabTable({ regime, taxableIncome, ageGroup }) {
  const slabs = slabBreakdown(taxableIncome, regime, ageGroup);
  return (
    <div>
      <h4>{REGIME_NAMES[regime]} slabs</h4>
      <div className="table-scroll-wrap">
        <table className="pay-table">
          <thead><tr><th>Income</th><th>Rate</th><th>Your income in it</th><th>Tax</th></tr></thead>
          <tbody>
            {slabs.map((s) => (
              <tr key={s.from}>
                <td>{slabLabel(s)}</td>
                <td>{Math.round(s.rate * 100)}%</td>
                <td>{rupees(s.amount)}</td>
                <td>{rupees(s.tax)}</td>
              </tr>
            ))}
            <tr className="pay-total">
              <td colSpan="2">Total</td>
              <td>{rupees(taxableIncome)}</td>
              <td>{rupees(slabs.reduce((t, s) => t + s.tax, 0))}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
