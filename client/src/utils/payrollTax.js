/**
 * Salary and income-tax calculations for one employee and one tax year (April to March).
 * Pure functions with no React or API code. Rates cover tax years 2025-26 and 2026-27.
 */
import { SAVINGS_KEYS, isProofStage, onlyApproved } from './payrollClaims.js';

/** Optional heads are left out of the sheets of people who do not get them. */
export const EARNING_HEADS = [
  { key: 'basic', label: 'Basic' },
  { key: 'hra', label: 'House Rent Allowance' },
  { key: 'lta', label: 'Leave Travel Allowance', optional: true },
  { key: 'childEdu', label: 'Children Education Allowance', optional: true },
  { key: 'other', label: 'Other Allowance' },
  { key: 'food', label: 'Food Allowance' },
];

/** Start years with rates in this file. */
export const TAX_YEARS = [2026, 2025];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Calendar month numbers in tax-year order. */
export const TAX_MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];

const METROS_2025 = ['Mumbai', 'Delhi', 'Kolkata', 'Chennai'];
const METROS_2026 = [...METROS_2025, 'Bengaluru', 'Hyderabad', 'Pune', 'Ahmedabad'];
export const RENT_CITIES = [...METROS_2026, 'Other city'];

const NEW_SLABS = [
  [400000, 0], [800000, 0.05], [1200000, 0.1], [1600000, 0.15], [2000000, 0.2], [2400000, 0.25], [Infinity, 0.3],
];
const OLD_EXEMPT = { below60: 250000, senior: 300000, superSenior: 500000 };

const REGIMES = {
  new: { standardDeduction: 75000, rebateLimit: 1200000, maxRebate: 60000, employerNps: 0.14 },
  old: { standardDeduction: 50000, rebateLimit: 500000, maxRebate: 12500, employerNps: 0.1 },
};

export const REGIME_NAMES = { new: 'New regime', old: 'Old regime' };

/** Tax-free education allowance per child and month, for at most two children. */
export const childEducationLimit = (taxYear) => (taxYear >= 2026 ? 3000 : 100);

export const LIMITS = { sec80C: 150000, nps: 50000, homeLoan: 200000, professionalTax: 2500 };

export const num = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};
const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

export const taxYearLabel = (startYear) => `${startYear}-${String(startYear + 1).slice(2)}`;
export const taxYearDates = (startYear) => `1 April ${startYear} to 31 March ${startYear + 1}`;
export const calendarYear = (startYear, month) => (month >= 4 ? startYear : startYear + 1);
export const monthLabel = (startYear, month) => `${MONTH_NAMES[month - 1]} ${calendarYear(startYear, month)}`;

/** Tax year and month to open first: today's, or the nearest one with known rates. */
export function currentPeriod(today = new Date()) {
  const month = today.getMonth() + 1;
  const startYear = month >= 4 ? today.getFullYear() : today.getFullYear() - 1;
  if (startYear > TAX_YEARS[0]) return { taxYear: TAX_YEARS[0], month: 3 };
  return { taxYear: startYear, month };
}

/** Used until HR enters a salary structure: Basic 50%, HRA 40% of Basic, food up to 3,000, rest Other. */
export function defaultStructure(monthlyGross) {
  const gross = Math.round(num(monthlyGross));
  const basic = Math.round(gross * 0.5);
  const hra = Math.round(basic * 0.4);
  const food = Math.min(3000, gross - basic - hra);
  return { basic, hra, other: gross - basic - hra - food, food };
}

/** Employee PF for a month. The wage ceiling rose from 15,000 to 25,000 on 17 September 2026. */
export function employeePf(basic, basis, year, month) {
  if (basis === 'none') return 0;
  if (basis === 'full') return Math.round(basic * 0.12);
  const at = (ceiling) => Math.min(basic, ceiling) * 0.12;
  const position = year * 12 + month;
  const change = 2026 * 12 + 9;
  if (position < change) return Math.round(at(15000));
  if (position > change) return Math.round(at(25000));
  return Math.round((at(15000) * 16 + at(25000) * 14) / 30);
}

function slabTax(income, slabs) {
  let tax = 0;
  let from = 0;
  for (const [upTo, rate] of slabs) {
    if (income > from) tax += (Math.min(income, upTo) - from) * rate;
    from = upTo;
  }
  return Math.round(tax);
}

function slabsFor(regime, ageGroup) {
  if (regime === 'new') return NEW_SLABS;
  const exempt = OLD_EXEMPT[ageGroup] || OLD_EXEMPT.below60;
  return [[exempt, 0], [500000, 0.05], [1000000, 0.2], [Infinity, 0.3]];
}

/** The slabs of a regime, with the part of the income in each and its tax. */
export function slabBreakdown(income, regime, ageGroup = 'below60') {
  let from = 0;
  return slabsFor(regime, ageGroup)
    .map(([upTo, rate]) => {
      const amount = Math.max(0, Math.min(income, upTo) - from);
      const slab = { from, upTo, rate, amount, tax: amount * rate };
      from = upTo;
      return slab;
    })
    .filter((slab) => slab.upTo > slab.from);
}

function surchargeOn(income, tax, regime, slabs) {
  const bands = [[5000000, 0.1], [10000000, 0.15], [20000000, 0.25]];
  if (regime === 'old') bands.push([50000000, 0.37]);
  const index = bands.findLastIndex(([over]) => income > over);
  if (index < 0) return 0;
  const [threshold, rate] = bands[index];
  // Marginal relief: crossing a threshold cannot cost more than the income above it.
  const taxAtThreshold = slabTax(threshold, slabs) * (1 + (index > 0 ? bands[index - 1][1] : 0));
  const cap = taxAtThreshold + (income - threshold) - tax;
  return Math.round(Math.max(0, Math.min(tax * rate, cap)));
}

/** Tax on an already rounded taxable income. */
export function incomeTax(income, regime, ageGroup = 'below60') {
  const rules = REGIMES[regime];
  const slabs = slabsFor(regime, ageGroup);
  const tax = slabTax(income, slabs);
  let rebate = 0;
  if (income <= rules.rebateLimit) rebate = Math.min(tax, rules.maxRebate);
  // New regime only: just above 12 lakh, tax cannot exceed the income above 12 lakh.
  else if (regime === 'new') rebate = Math.max(0, tax - (income - rules.rebateLimit));
  const surcharge = surchargeOn(income, tax, regime, slabs);
  const cess = Math.round((tax - rebate + surcharge) * 0.04);
  const total = Math.round((tax - rebate + surcharge + cess) / 10) * 10; // tax is payable to the nearest 10 rupees
  return { tax, rebate, surcharge, cess, total };
}

/** How much more must be claimed before the old regime costs no more than the new one. 0 when it already does. */
export function extraClaimsForOld({ regimes }, ageGroup) {
  const { taxableIncome } = regimes.old;
  let enough = taxableIncome / 10;
  let tooLittle = -1;
  while (enough - tooLittle > 1) {
    const middle = Math.floor((enough + tooLittle) / 2);
    if (incomeTax(taxableIncome - middle * 10, 'old', ageGroup).total <= regimes.new.total) enough = middle;
    else tooLittle = middle;
  }
  return enough * 10;
}

/** Pay is for the days worked: from the joining date, without unpaid days. An amount entered by HR always counts as it is. */
function buildMonths(taxYear, salary, structure, period) {
  const joined = /^\d{4}-\d{2}/.test(salary.joiningDate || '') ? salary.joiningDate.split('-').map(Number) : null;
  const periodIndex = TAX_MONTHS.indexOf(period);
  return TAX_MONTHS.map((month, index) => {
    const year = calendarYear(taxYear, month);
    const entered = salary.months?.[month] || {};
    const employed = !joined || year * 12 + month >= joined[0] * 12 + joined[1];
    const days = new Date(year, month, 0).getDate();
    const joinedThisMonth = joined && joined[0] === year && joined[1] === month;
    const possibleDays = !employed ? 0 : joinedThisMonth ? days - Math.max(1, joined[2] || 1) + 1 : days;
    const unpaidDays = Math.min(possibleDays, num(entered.unpaidDays));
    const paidDays = possibleDays - unpaidDays;
    const share = paidDays / days;
    const row = { month, year, label: monthLabel(taxYear, month), employed, projected: index > periodIndex, paidDays, unpaidDays };
    for (const { key } of EARNING_HEADS) {
      row[key] = !employed ? 0 : entered[key] == null ? Math.round(num(structure[key]) * share) : num(entered[key]);
    }
    row.employerNps = Math.round(num(salary.employerNps) * share);
    row.gross = sum(EARNING_HEADS, ({ key }) => row[key]);
    row.pf = employed ? employeePf(row.basic, salary.pfBasis, year, month) : 0;
    const professionalTax = month === 2 && salary.professionalTaxFeb != null ? salary.professionalTaxFeb : salary.professionalTax;
    row.professionalTax = row.gross > 0 ? num(professionalTax) : 0;
    row.enteredTds = employed && entered.tds != null ? num(entered.tds) : null;
    return row;
  });
}

function hraExemption(months, declaration, taxYear) {
  const rent = num(declaration.monthlyRent);
  if (!rent) return [];
  const metro = (taxYear >= 2026 ? METROS_2026 : METROS_2025).includes(declaration.rentCity);
  return months.filter((m) => m.employed).map((m) => {
    const cityLimit = Math.round(m.basic * (metro ? 0.5 : 0.4));
    const rentLimit = Math.max(0, Math.round(rent - m.basic * 0.1));
    return {
      month: m.month, label: m.label, metro, rent, hra: m.hra, basic: m.basic,
      cityLimit, rentLimit, exempt: Math.min(m.hra, cityLimit, rentLimit),
    };
  });
}

/** Allowances that are tax-free in the old regime. */
function exemptionRows(months, hraRows, declaration, previous, taxYear) {
  const childLimit = childEducationLimit(taxYear) * Math.min(2, num(declaration.schoolChildren));
  return [
    { section: '10(13A)', label: 'House rent allowance', amount: sum(hraRows, (r) => r.exempt) },
    { section: '10(14)', label: 'Children education allowance', amount: sum(months, (m) => Math.min(m.childEdu, childLimit)) },
    { section: '10(5)', label: 'Leave travel', amount: Math.min(sum(months, (m) => m.lta), num(declaration.ltaSpent)) },
    { section: '', label: 'Allowed by previous employer', amount: num(previous.exemptions) },
  ].filter((r) => r.amount > 0);
}

/** The employer's own NPS payment is income first, and then deducted up to a share of Basic, in both regimes. */
function employerNpsRow(regime, months) {
  return {
    code: '80CCD(2)',
    label: 'Employer NPS contribution',
    amount: sum(months, (m) => m.employerNps),
    limit: Math.round(sum(months, (m) => m.basic) * REGIMES[regime].employerNps),
  };
}

const withAllowed = (rows) => rows.filter((r) => r.amount > 0).map((r) => ({ ...r, allowed: Math.min(r.amount, r.limit) }));

function chapterViaDeductions(months, declaration, previous) {
  const pf = sum(months, (m) => m.pf) + num(previous.pf);
  const selfLimit = declaration.ageGroup && declaration.ageGroup !== 'below60' ? 50000 : 25000;
  return [
    { code: '80C', label: 'PF, PPF, ELSS, life insurance and similar', amount: pf + sum(SAVINGS_KEYS, (key) => num(declaration[key])), limit: LIMITS.sec80C },
    { code: '80CCD(1B)', label: 'Own NPS contribution', amount: num(declaration.nps), limit: LIMITS.nps },
    { code: '80D', label: 'Health insurance: self and family', amount: num(declaration.healthSelf), limit: selfLimit },
    { code: '80D', label: 'Health insurance: parents', amount: num(declaration.healthParents), limit: declaration.parentsSenior ? 50000 : 25000 },
    { code: '80E', label: 'Education loan interest', amount: num(declaration.educationLoan), limit: Infinity },
  ];
}

function computeRegime(regime, { months, exempt, claimRows, declaration, previous, annualGross }) {
  const old = regime === 'old';
  const viaRows = withAllowed([...(old ? claimRows : []), employerNpsRow(regime, months)]);
  const exemptRows = old ? exempt : [];
  const exemptions = sum(exemptRows, (r) => r.amount);
  const standardDeduction = Math.min(REGIMES[regime].standardDeduction, Math.max(0, annualGross - exemptions));
  const ownPt = old ? Math.min(LIMITS.professionalTax, sum(months, (m) => m.professionalTax)) : 0;
  const previousPt = old ? Math.min(LIMITS.professionalTax - ownPt, num(previous.professionalTax)) : 0;
  const sec16 = standardDeduction + ownPt + previousPt;
  const netSalary = Math.max(0, annualGross - exemptions - sec16);
  const otherIncome = num(declaration.otherIncome);
  const houseProperty = old ? -Math.min(LIMITS.homeLoan, num(declaration.homeLoanInterest)) : 0;
  const grossTotal = Math.max(0, netSalary + otherIncome + houseProperty);
  const viaTotal = Math.min(grossTotal, sum(viaRows, (r) => r.allowed));
  const taxableIncome = Math.round((grossTotal - viaTotal) / 10) * 10;
  return {
    regime, exemptRows, viaRows, exemptions, standardDeduction, ownPt, previousPt, sec16, netSalary, otherIncome, houseProperty,
    grossTotal, viaTotal, taxableIncome, ...incomeTax(taxableIncome, regime, declaration.ageGroup),
  };
}

/**
 * The months with TDS: HR's entry when there is one, otherwise an even share of the tax still due.
 * `finalTax` replaces the yearly tax from January, when only approved claims count.
 */
function withTds(monthsBefore, annualTax, finalTax, previousTds) {
  const months = monthsBefore.map((m) => ({ ...m }));
  let due = annualTax - previousTds;
  const employed = months.filter((m) => m.employed);
  const firstFinal = employed.findIndex((m) => m.month <= 3);
  employed.forEach((m, index) => {
    if (index === firstFinal) due += finalTax - annualTax;
    m.tds = m.enteredTds ?? Math.round(Math.max(0, due) / (employed.length - index));
    due -= m.tds;
  });
  months.forEach((m) => {
    m.tds = m.tds || 0;
    m.net = m.gross - m.pf - m.professionalTax - m.tds;
  });
  return months;
}

/**
 * Complete result for the payroll page. `period` is the calendar month of the slip.
 * `proofs` are the employee's proofs of claims. Leave them out to count every claim, as the calculator does.
 */
export function computePayroll({ taxYear, period, salaryMonthly, salary = {}, declaration = {}, proofs, today }) {
  const structure = salary.structure || defaultStructure(salaryMonthly);
  const plainMonths = buildMonths(taxYear, salary, structure, period);
  const previous = declaration.hasPreviousEmployer ? declaration.previousEmployer || {} : {};
  const heads = EARNING_HEADS.map((head) => {
    const ytd = sum(plainMonths.filter((m) => !m.projected), (m) => m[head.key]);
    const projected = sum(plainMonths.filter((m) => m.projected), (m) => m[head.key]);
    return { ...head, monthly: plainMonths.find((m) => m.month === period)[head.key], ytd, projected, total: ytd + projected };
  }).filter((h) => !h.optional || h.total > 0 || num(structure[h.key]) > 0);
  const ownGross = sum(heads, (h) => h.total);
  const previousGross = num(previous.gross);
  const perquisites = num(salary.perquisites);
  const employerNps = sum(plainMonths, (m) => m.employerNps);
  const annualGross = ownGross + previousGross + perquisites + employerNps;

  const computeWith = (claims) => {
    const hraRows = hraExemption(plainMonths, claims, taxYear);
    const input = {
      months: plainMonths, declaration: claims, previous, annualGross,
      exempt: exemptionRows(plainMonths, hraRows, claims, previous, taxYear),
      claimRows: chapterViaDeductions(plainMonths, claims, previous),
    };
    return { hraRows, regimes: { new: computeRegime('new', input), old: computeRegime('old', input) } };
  };
  const monthsEmployed = plainMonths.filter((m) => m.employed).length;
  const declared = computeWith(declaration);
  const approved = proofs ? computeWith(onlyApproved(declaration, proofs, monthsEmployed)) : declared;
  const proofStage = Boolean(proofs) && isProofStage(taxYear, period, today);
  const { hraRows, regimes } = proofStage ? approved : declared;
  const regime = declaration.regime === 'old' ? 'old' : 'new';
  const selected = regimes[regime];

  const previousTds = num(previous.tds);
  const tdsFor = (key, final) => withTds(plainMonths, declared.regimes[key].total, final[key].total, previousTds);
  const monthsByRegime = { new: tdsFor('new', regimes), old: tdsFor('old', regimes) };
  const months = monthsByRegime[regime];
  // What happens from January when nothing more is approved.
  const unapproved = {
    extraTax: approved.regimes[regime].total - declared.regimes[regime].total,
    tdsPerMonth: tdsFor(regime, approved.regimes).find((m) => m.month === 3).tds,
    tdsAsDeclared: tdsFor(regime, declared.regimes).find((m) => m.month === 3).tds,
  };
  const paid = months.filter((m) => m.employed && !m.projected);
  const remainingMonths = months.filter((m) => m.employed && m.projected).length;
  const tdsTillDate = sum(paid, (m) => m.tds);
  const netTax = selected.total - tdsTillDate - previousTds;

  return {
    structure, months, monthsByRegime, heads, ownGross, previousGross, perquisites, employerNps, annualGross, hraRows, regimes, regime, selected,
    monthsEmployed, proofStage, unapproved,
    current: months.find((m) => m.month === period),
    previousTds, tdsTillDate, netTax, remainingMonths,
    calculatedTdsMonths: paid.filter((m) => m.enteredTds == null).length,
    taxPerMonth: remainingMonths ? Math.round(Math.max(0, netTax) / remainingMonths) : 0,
  };
}
