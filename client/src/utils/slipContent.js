/**
 * The content of the payslip and the tax slip, used by the page and by the PDF, so that both always agree.
 */
import { amountInWords } from './amountInWords.js';
import { rupees } from './money.js';
import { sectionName } from './payrollClaims.js';
import { REGIME_NAMES, taxYearDates, taxYearLabel } from './payrollTax.js';

const formatDate = (iso) => (iso ? iso.split('-').reverse().join('/') : 'Not entered');
const panOf = (declaration, employee) => declaration.pan || employee.pan || 'Not entered';

/** True while the month has not begun yet, so its slip is only a forecast. */
export const isFutureMonth = ({ year, month }, today = new Date()) =>
  year * 12 + month > today.getFullYear() * 12 + today.getMonth() + 1;

/** Rows are [label, this month, since April]. */
export function payslipContent({ result, employee, declaration, salary, taxYear, periodLabel }) {
  const m = result.current;
  const toDate = result.months.slice(0, result.months.indexOf(m) + 1);
  const row = (label, pick) => [label, pick(m), toDate.reduce((t, x) => t + pick(x), 0)];
  const bank = [employee.bankName, employee.bankEnding && `ending ${employee.bankEnding}`].filter(Boolean).join(', ');
  const employerPays = [
    m.pf > 0 && `${rupees(m.pf)} into your provident fund`,
    m.employerNps > 0 && `${rupees(m.employerNps)} into your NPS`,
  ].filter(Boolean);

  return {
    title: isFutureMonth(m) ? 'Projected payslip' : 'Payslip',
    subtitle: periodLabel,
    details: [
      ['Employee code', employee.id],
      ['Employee name', employee.name],
      ['Designation', employee.designation],
      ['Department', employee.department],
      ['Location', employee.location || 'Not entered'],
      ['Date of joining', formatDate(salary.joiningDate)],
      ['PAN', panOf(declaration, employee)],
      ['UAN', employee.uan || 'Not entered'],
      ['Bank', bank || 'Not entered'],
      ['Days paid / unpaid', `${m.paidDays} / ${m.unpaidDays}`],
      ['Tax regime', REGIME_NAMES[result.regime]],
      ['Tax year', taxYearLabel(taxYear)],
    ],
    earnings: result.heads.map((h) => row(h.label, (x) => x[h.key])),
    grossPay: row('Gross pay', (x) => x.gross),
    deductions: [
      row('Provident Fund (your share)', (x) => x.pf),
      row('Professional tax', (x) => x.professionalTax),
      row('Income tax (TDS)', (x) => x.tds),
    ],
    totalDeductions: row('Total deductions', (x) => x.gross - x.net),
    netPay: m.net,
    netPayInWords: amountInWords(m.net),
    employerNote: employerPays.length ? `Your employer also pays ${employerPays.join(' and ')}. It is not part of the gross pay above.` : '',
  };
}

const section = (title) => ({ section: title });
const line = (label, value) => ({ label, value });
const total = (label, value) => ({ label, value, strong: true });

/** Rows are a { section }, a { label, value } line, or a { label, cells } line with one amount per column. */
export function taxSlipContent({ result, employee, declaration, salary, taxYear, periodLabel }) {
  const r = result.selected;
  const previousName = result.previousGross && declaration.previousEmployer?.name;
  return {
    title: 'Tax Slip',
    subtitle: 'Income Tax Computation Statement',
    details: [
      ['Employee code', employee.id],
      ['PAN', panOf(declaration, employee)],
      ['Employee name', employee.name],
      ['Date of joining', formatDate(salary.joiningDate)],
      ['Tax regime', REGIME_NAMES[result.regime]],
      ['Tax year', taxYearDates(taxYear)],
      ['Designation', employee.designation],
      ['Period', periodLabel],
    ],
    columns: ['Heads of income', 'Monthly (A)', 'Actual to date (B)', 'Projected (C)', 'Total (B+C)'],
    rows: [
      section('Income from salary'),
      ...result.heads.map((h) => ({ label: h.label, cells: [h.monthly, h.ytd, h.projected, h.total] })),
      line('Salary from this employer', result.ownGross),
      line(`Salary from previous employer${previousName ? ` (${previousName})` : ''}`, result.previousGross),
      line('Perquisites', result.perquisites),
      ...(result.employerNps > 0 ? [line('Employer NPS contribution', result.employerNps)] : []),
      total('Total annual gross salary', result.annualGross),

      section('Less: tax-free allowances'),
      ...r.exemptRows.map((e) => line(e.section ? `${e.label} (${sectionName(e.section, taxYear)})` : e.label, e.amount)),
      total('Total exemptions', r.exemptions),

      section(`Less: deductions from salary (${sectionName('16', taxYear)})`),
      line('Standard deduction', r.standardDeduction),
      line('Professional tax', r.ownPt),
      line('Professional tax deducted by previous employer', r.previousPt),
      total('Total deductions', r.sec16),
      total('Net salary income', r.netSalary),

      section('Add or less: other income'),
      line('Income from other sources', r.otherIncome),
      line('Income or loss from house property', r.houseProperty),
      total('Gross total income', r.grossTotal),

      section('Less: savings, insurance and other claims'),
      ...r.viaRows.map((v) => line(`${v.label} (${sectionName(v.code, taxYear)})`, v.allowed)),
      total('Total of these deductions', r.viaTotal),
      total('Total taxable income (nearest ₹10)', r.taxableIncome),

      section('Tax'),
      line('Tax on total income', r.tax),
      line(`Less: rebate (${sectionName('87A', taxYear)}) and marginal relief`, r.rebate),
      line('Surcharge', r.surcharge),
      line('Health and education cess at 4%', r.cess),
      total('Total tax payable (nearest ₹10)', r.total),
      line(`TDS to ${periodLabel}`, result.tdsTillDate),
      line('TDS by previous employer', result.previousTds),
      total(result.netTax < 0 ? 'Excess tax deducted' : 'Net tax still payable', Math.abs(result.netTax)),
      line(`TDS in ${periodLabel} (included above)`, result.current.tds),
      line('Remaining months', result.remainingMonths),
      total('Tax per remaining month', result.taxPerMonth),
    ],
  };
}

const less = (value) => (value > 0 ? `− ${rupees(value)}` : rupees(0));

/** The tax calculation step by step: { label, strong, show(regime) } */
export const regimeSteps = (result, taxYear) =>
  [
    ['Gross salary for the year', () => rupees(result.annualGross)],
    ['HRA and other exemptions', (r) => less(r.exemptions)],
    ['Standard deduction', (r) => less(r.standardDeduction)],
    ['Professional tax', (r) => less(r.ownPt + r.previousPt)],
    ['Other income', (r) => rupees(r.otherIncome)],
    ['Home loan interest', (r) => less(-r.houseProperty)],
    ['Savings, insurance, NPS and other claims', (r) => less(r.viaTotal)],
    ['Taxable income', (r) => rupees(r.taxableIncome), true],
    ['Tax by slab', (r) => rupees(r.tax)],
    [`Rebate (${sectionName('87A', taxYear)}) and marginal relief`, (r) => less(r.rebate)],
    ['Surcharge', (r) => rupees(r.surcharge)],
    ['Health and education cess (4%)', (r) => rupees(r.cess)],
    ['Tax for the year (nearest ₹10)', (r) => rupees(r.total), true],
  ].map(([label, show, strong]) => ({ label, strong, show: (regime) => show(result.regimes[regime]) }));

export const slabLabel = ({ from, upTo }) => (upTo === Infinity ? `Above ${rupees(from)}` : `${rupees(from)} – ${rupees(upTo)}`);

/** The months at work with the TDS added up: { month, label, projected, gross, tds, total } */
export function tdsByMonth(months) {
  let sum = 0;
  return months.filter((m) => m.employed).map((m) => {
    sum += m.tds;
    return { month: m.month, label: m.label, projected: m.projected, gross: m.gross, tds: m.tds, total: sum };
  });
}

/** Said on a slip whose figures are not all entered by HR. */
export function slipNotes({ result, salarySaved }) {
  return [
    !salarySaved && 'Estimated: HR has not entered the salary breakup yet.',
    result.calculatedTdsMonths > 0 &&
      `TDS for ${result.calculatedTdsMonths} month(s) to date is calculated because HR has not entered the amount deducted.`,
  ].filter(Boolean);
}
