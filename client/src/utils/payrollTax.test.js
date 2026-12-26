import test from 'node:test';
import assert from 'node:assert/strict';
import { amountInWords } from './amountInWords.js';
import { isProofStage, sectionName } from './payrollClaims.js';
import { computePayroll, employeePf, extraClaimsForOld, incomeTax, slabBreakdown } from './payrollTax.js';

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

test('the slab breakdown adds up to the tax by slab', () => {
  for (const regime of ['new', 'old']) {
    const slabs = slabBreakdown(1862500, regime);
    assert.equal(Math.round(slabs.reduce((t, s) => t + s.tax, 0)), incomeTax(1862500, regime).tax);
    assert.equal(slabs.reduce((t, s) => t + s.amount, 0), 1862500);
  }
  // Up to 5 lakh is free above 80, so there is no empty slab.
  assert.deepEqual(slabBreakdown(700000, 'old', 'superSenior').map((s) => [s.from, s.amount, s.tax]), [[0, 500000, 0], [500000, 200000, 40000], [1000000, 0, 0]]);
});

test('every payslip has its tax and net pay in both regimes', () => {
  const r = run({ salary: { structure: { basic: 100000, hra: 40000, other: 60000, food: 0 }, pfBasis: 'none' }, declaration: { regime: 'old', sec80C: 150000 } });
  const tds = (regime) => r.monthsByRegime[regime].reduce((t, m) => t + m.tds, 0);
  assert.equal(tds('new'), r.regimes.new.total);
  assert.equal(tds('old'), r.regimes.old.total);
  assert.equal(r.months, r.monthsByRegime.old);
  assert.equal(r.monthsByRegime.new[0].net, 200000 - r.monthsByRegime.new[0].tds);
});

test('finds the claims that make the old regime as cheap as the new one', () => {
  const salary = { structure: { basic: 100000, hra: 40000, other: 60000, food: 0 }, pfBasis: 'none' };
  const r = run({ salary });
  const extra = extraClaimsForOld(r);
  const oldTax = (claims) => incomeTax(r.regimes.old.taxableIncome - claims, 'old').total;
  assert.ok(extra > 0 && oldTax(extra) <= r.regimes.new.total && oldTax(extra - 10) > r.regimes.new.total);
  const cheap = run({ salary: { ...salary }, declaration: { homeLoanInterest: 200000, sec80C: 150000, nps: 50000, monthlyRent: 90000, rentCity: 'Mumbai', healthSelf: 25000, healthParents: 25000, educationLoan: 300000 } });
  assert.ok(cheap.regimes.old.total < cheap.regimes.new.total);
  assert.equal(extraClaimsForOld(cheap), 0);
});

test('allowances and separate savings lower the tax in the old regime only', () => {
  const r = run({
    salary: { structure: { basic: 50000, hra: 0, lta: 5000, childEdu: 6000, other: 39000, food: 0 }, pfBasis: 'none' },
    declaration: { schoolChildren: 1, ltaSpent: 45000, ppf: 30000, elss: 24000, lifeInsurance: 10000, tuitionFees: 20000, homeLoanPrincipal: 80000 },
  });
  assert.equal(r.regimes.old.exemptions, 36000 + 45000);
  assert.equal(r.regimes.old.viaTotal, 150000);
  assert.equal(r.regimes.new.exemptions + r.regimes.new.viaTotal, 0);
  assert.deepEqual(r.heads.map((h) => h.key), ['basic', 'hra', 'lta', 'childEdu', 'other', 'food']);
  assert.deepEqual(run().heads.map((h) => h.key), ['basic', 'hra', 'other', 'food']);
  const before = run({ taxYear: 2025, salary: { structure: { basic: 50000, childEdu: 6000 }, pfBasis: 'none' }, declaration: { schoolChildren: 5 } });
  assert.equal(before.regimes.old.exemptions, 2400);
});

test('employer NPS is income first and then deducted up to the share of Basic', () => {
  const r = run({ salary: { ...base.salary, employerNps: 7000 } });
  assert.equal(r.annualGross, 1284000);
  assert.equal(r.regimes.new.viaTotal, 84000);
  assert.equal(r.regimes.old.viaTotal, 60000);
  assert.equal(r.current.gross, 100000);
});

test('pay is for the days worked, and an entered amount counts as it is', () => {
  const r = run({ salary: { ...base.salary, joiningDate: '2026-06-16', months: { 7: { unpaidDays: 31 }, 8: { unpaidDays: 5, basic: 50000 } }, professionalTax: 200, professionalTaxFeb: 300 } });
  const [, may, june, july, august] = r.months;
  assert.deepEqual([may.gross, may.paidDays, june.paidDays, june.basic, june.gross], [0, 0, 15, 25000, 50000]);
  assert.deepEqual([july.gross, july.professionalTax, july.unpaidDays], [0, 0, 31]);
  assert.deepEqual([august.basic, august.hra], [50000, Math.round(20000 * 26 / 31)]);
  assert.deepEqual([r.months[9].professionalTax, r.months[10].professionalTax], [200, 300]);
});

test('from January only approved claims count, and the TDS adds up', () => {
  const claims = { regime: 'old', ppf: 100000, homeLoanInterest: 200000, monthlyRent: 30000, rentCity: 'Pune' };
  const proofs = [
    { claim: 'ppf', amount: 150000, status: 'Approved' },
    { claim: 'homeLoanInterest', amount: 120000, status: 'Approved' },
    { claim: 'monthlyRent', amount: 360000, status: 'Pending' },
  ];
  const at = (period, today) => run({ period, declaration: claims, proofs, today });
  const december = at(12, new Date(2026, 11, 26));
  const january = at(1, new Date(2027, 0, 5));
  assert.equal(december.regimes.old.taxableIncome, 1200000 - 240000 - 50000 - 200000 - 100000);
  assert.equal(january.regimes.old.taxableIncome, 1200000 - 50000 - 120000 - 100000);
  assert.equal(january.months[0].tds, december.months[0].tds);
  assert.equal(december.unapproved.extraTax, january.selected.total - december.selected.total);
  assert.equal(december.unapproved.tdsPerMonth, january.months[11].tds);
  assert.equal(january.months.reduce((t, m) => t + m.tds, 0), january.selected.total);
  // Looking ahead in December, and the years before proofs existed, count what is declared.
  assert.equal(at(1, new Date(2026, 11, 26)).selected.total, december.selected.total);
  assert.equal(isProofStage(2025, 2, new Date(2026, 11, 26)), false);
});

test('sections have new numbers from tax year 2026-27, and amounts can be written in words', () => {
  assert.deepEqual([sectionName('80C', 2025), sectionName('80C', 2026), sectionName('10(13A)', 2026)], ['Section 80C', 'Section 123', 'Schedule III']);
  assert.equal(amountInWords(126709), 'One lakh twenty-six thousand seven hundred nine rupees only');
  assert.equal(amountInWords(10020015), 'One crore twenty thousand fifteen rupees only');
  assert.equal(amountInWords(-5), 'Zero rupees only');
});
