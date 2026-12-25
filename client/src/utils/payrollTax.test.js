import test from 'node:test';
import assert from 'node:assert/strict';
import { computePayroll, employeePf, incomeTax } from './payrollTax.js';

const base = {
  taxYear: 2026,
  period: 11,
  salary: { structure: { basic: 50000, hra: 20000, other: 27000, food: 3000 }, pfBasis: 'none' },
  declaration: {},
};
const run = (over = {}) => computePayroll({ ...base, ...over });

test('new regime slabs and rebate', () => {
  assert.equal(incomeTax(400000, 'new').total, 0);
  assert.deepEqual(incomeTax(1200000, 'new'), { tax: 60000, rebate: 60000, surcharge: 0, cess: 0, total: 0 });
  assert.equal(incomeTax(2400000, 'new').tax, 300000);
  assert.equal(incomeTax(3000000, 'new').tax, 480000);
});

test('new regime marginal relief just above 12 lakh', () => {
  assert.equal(incomeTax(1210000, 'new').total, 10400);
  assert.equal(incomeTax(1300000, 'new').total, 78000);
});

test('old regime slabs by age and rebate', () => {
  assert.equal(incomeTax(500000, 'old').total, 0);
  assert.equal(incomeTax(1000000, 'old').total, 117000);
  assert.equal(incomeTax(1000000, 'old', 'senior').total, 114400);
  assert.equal(incomeTax(1000000, 'old', 'superSenior').total, 104000);
});

test('surcharge has marginal relief at 50 lakh', () => {
  const at = incomeTax(5000000, 'new');
  const above = incomeTax(5010000, 'new');
  assert.equal(at.surcharge, 0);
  assert.equal(above.tax + above.surcharge, at.tax + 10000);
  assert.equal(incomeTax(8000000, 'new').surcharge, 198000);
});

test('year is April to March with year-to-date and projected parts', () => {
  const r = run();
  assert.equal(r.months[0].label, 'April 2026');
  assert.equal(r.months[11].label, 'March 2027');
  assert.deepEqual([r.heads[0].ytd, r.heads[0].projected, r.heads[0].total], [400000, 200000, 600000]);
  assert.equal(r.annualGross, 1200000);
  assert.equal(r.remainingMonths, 4);
});

test('entered months replace the standard salary, including zero', () => {
  const r = run({ salary: { ...base.salary, months: { 4: { basic: 0 }, 5: { basic: 40000 } } } });
  assert.equal(r.heads[0].total, 540000);
});

test('previous employer income and TDS are added for a mid-year joiner', () => {
  const r = run({
    salary: { ...base.salary, joiningDate: '2026-10-01' },
    declaration: { hasPreviousEmployer: true, previousEmployer: { gross: 900000, tds: 30000 } },
  });
  assert.equal(r.ownGross, 600000);
  assert.equal(r.annualGross, 1500000);
  assert.equal(r.selected.taxableIncome, 1425000);
  assert.equal(r.months.reduce((t, m) => t + m.tds, 0) + 30000, r.selected.total);
});

test('previous employer figures are ignored when the answer is No', () => {
  const r = run({ declaration: { hasPreviousEmployer: false, previousEmployer: { gross: 900000 } } });
  assert.equal(r.annualGross, 1200000);
});

test('declarations reduce tax only in the old regime', () => {
  const r = run({
    declaration: { regime: 'old', monthlyRent: 25000, rentCity: 'Pune', sec80C: 200000, homeLoanInterest: 300000 },
  });
  assert.equal(r.hraRows[0].exempt, 20000);
  assert.equal(r.regimes.old.exemptions, 240000);
  assert.equal(r.regimes.old.viaTotal, 150000);
  assert.equal(r.regimes.old.houseProperty, -200000);
  assert.equal(r.regimes.old.taxableIncome, 560000);
  assert.equal(r.regimes.new.taxableIncome, 1125000);
});

test('HRA limit depends on the city and the tax year', () => {
  const declaration = { monthlyRent: 60000, rentCity: 'Pune' };
  assert.equal(run({ declaration }).hraRows[0].cityLimit, 25000);
  assert.equal(run({ declaration, taxYear: 2025 }).hraRows[0].cityLimit, 20000);
});

test('monthly TDS adds up to the annual tax, around an entered month', () => {
  const r = run({
    salary: { structure: { basic: 100000, hra: 40000, other: 60000, food: 0 }, pfBasis: 'none', months: { 6: { tds: 5000 } } },
  });
  assert.equal(r.months[2].tds, 5000);
  assert.equal(r.months.reduce((t, m) => t + m.tds, 0), r.selected.total);
});

test('PF follows the wage ceiling change of September 2026', () => {
  assert.equal(employeePf(40000, 'ceiling', 2026, 8), 1800);
  assert.equal(employeePf(40000, 'ceiling', 2026, 9), 2360);
  assert.equal(employeePf(40000, 'ceiling', 2026, 10), 3000);
  assert.equal(employeePf(40000, 'full', 2026, 10), 4800);
  assert.equal(employeePf(40000, 'none', 2026, 10), 0);
});
