import test from 'node:test';
import assert from 'node:assert/strict';
import { computePayroll } from './payrollTax.js';
import { isFutureMonth, payslipContent, slipNotes, taxSlipContent, tdsByMonth } from './slipContent.js';
import { makePayslipPdf, makeTaxSlipPdf } from './slipPdf.js';

const declaration = { regime: 'old', monthlyRent: 35000, rentCity: 'Pune', ppf: 30000 };
const salary = { structure: { basic: 75000, hra: 37500, other: 37500 }, pfBasis: 'full', professionalTax: 200 };
const slip = {
  result: computePayroll({ taxYear: 2026, period: 8, salary, declaration }),
  employee: { id: 'T1', name: 'Test Person', designation: 'Tester', department: 'Testing' },
  declaration, salary, taxYear: 2026, periodLabel: 'August 2026', salarySaved: true,
};

test('the payslip adds up, for the month and since April', () => {
  const c = payslipContent(slip);
  const sum = (rows, column) => rows.reduce((t, row) => t + row[column], 0);
  for (const column of [1, 2]) {
    assert.equal(sum(c.earnings, column), c.grossPay[column]);
    assert.equal(sum(c.deductions, column), c.totalDeductions[column]);
  }
  assert.equal(c.grossPay[2], 5 * c.grossPay[1]);
  assert.equal(c.netPay, c.grossPay[1] - c.totalDeductions[1]);
});

test('the tax slip ends with the tax of the year, and says what is estimated', () => {
  const value = (label) => taxSlipContent(slip).rows.find((r) => r.label === label).value;
  assert.equal(value('Total tax payable (nearest ₹10)'), slip.result.regimes.old.total);
  assert.equal(tdsByMonth(slip.result.months).at(-1).total, slip.result.regimes.old.total);
  assert.equal(slipNotes({ ...slip, salarySaved: false }).length, 2);
});

test('a slip is a forecast until its month begins', () => {
  assert.equal(isFutureMonth({ year: 2027, month: 1 }, new Date(2026, 11, 31)), true);
  assert.equal(isFutureMonth({ year: 2026, month: 12 }, new Date(2026, 11, 1)), false);
});

test('both PDFs are made, and the payslip fits on one page', () => {
  const company = { legalName: 'Test Company' };
  assert.equal(makePayslipPdf(slip, company).getNumberOfPages(), 1);
  const file = makeTaxSlipPdf(slip, company).output();
  assert.ok(file.startsWith('%PDF-') && file.includes('Test Company'));
});
