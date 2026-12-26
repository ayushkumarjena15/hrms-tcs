import { httpError } from '../../utils/httpError.js';
import { parseJsonSafe } from '../mappers.js';

const HEADS = ['basic', 'hra', 'lta', 'childEdu', 'other', 'food'];
const PAN = /^[A-Z]{5}\d{4}[A-Z]$/;
const LANDLORD_PAN_ABOVE = 100000;
const HISTORY_LIMIT = 20;

const badRequest = (message) => httpError(400, message);

/** Whole rupees, zero or more. Empty input stays null so "not entered" differs from 0. */
function amount(value, field) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1e10) {
    throw badRequest(`${field} must be a number of zero or more.`);
  }
  return Math.round(parsed);
}

const text = (value, max = 120) => String(value ?? '').trim().slice(0, max);
const oneOf = (value, allowed) => (allowed.includes(value) ? value : allowed[0]);

function cleanSalary(input = {}) {
  const joiningDate = text(input.joiningDate, 10);
  if (joiningDate && !/^\d{4}-\d{2}-\d{2}$/.test(joiningDate)) throw badRequest('Joining date is not valid.');

  const structure = {};
  for (const key of HEADS) structure[key] = amount(input.structure?.[key], `Monthly ${key}`) ?? 0;

  const months = {};
  for (let month = 1; month <= 12; month += 1) {
    const row = {};
    for (const key of [...HEADS, 'tds']) {
      const value = amount(input.months?.[month]?.[key], `Month ${month} ${key}`);
      if (value !== null) row[key] = value;
    }
    const unpaidDays = amount(input.months?.[month]?.unpaidDays, `Month ${month} unpaid days`);
    if (unpaidDays > 31) throw badRequest('Unpaid days cannot be more than 31 in a month.');
    if (unpaidDays) row.unpaidDays = unpaidDays;
    if (Object.keys(row).length) months[month] = row;
  }

  return {
    joiningDate,
    structure,
    months,
    pfBasis: oneOf(input.pfBasis, ['ceiling', 'full', 'none']),
    professionalTax: amount(input.professionalTax, 'Professional tax') ?? 0,
    professionalTaxFeb: amount(input.professionalTaxFeb, 'Professional tax in February'),
    perquisites: amount(input.perquisites, 'Perquisites') ?? 0,
    employerNps: amount(input.employerNps, 'Employer NPS') ?? 0,
  };
}

function readPan(value, label) {
  const pan = text(value, 10).toUpperCase();
  if (pan && !PAN.test(pan)) throw badRequest(`${label} must look like ABCDE1234F.`);
  return pan;
}

/** In the old regime a rent or home loan claim is only accepted with the details the claims form asks for. */
function assertClaimDetails(d) {
  if (d.regime !== 'old') return;
  if (d.monthlyRent && !(d.landlordName && d.landlordAddress)) throw badRequest("Enter the landlord's name and address for the rent claim.");
  if (d.monthlyRent * 12 > LANDLORD_PAN_ABOVE && !d.landlordPan) throw badRequest("Enter the landlord's PAN, because the rent is over ₹1,00,000 a year.");
  if (d.homeLoanInterest && !(d.lenderName && d.lenderPan)) throw badRequest("Enter the lender's name and PAN for the home loan interest.");
}

function cleanDeclaration(input = {}) {
  const out = {
    regime: oneOf(input.regime, ['new', 'old']),
    pan: readPan(input.pan, 'PAN'),
    ageGroup: oneOf(input.ageGroup, ['below60', 'senior', 'superSenior']),
    rentCity: text(input.rentCity, 40),
    landlordName: text(input.landlordName),
    landlordAddress: text(input.landlordAddress, 250),
    landlordPan: readPan(input.landlordPan, "The landlord's PAN"),
    landlordRelation: oneOf(input.landlordRelation, ['Not related', 'Parent', 'Spouse', 'Sibling', 'Other relative']),
    lenderName: text(input.lenderName),
    lenderPan: readPan(input.lenderPan, "The lender's PAN"),
    schoolChildren: Math.min(2, amount(input.schoolChildren, 'Children in school') ?? 0),
    parentsSenior: Boolean(input.parentsSenior),
    hasPreviousEmployer: Boolean(input.hasPreviousEmployer),
    previousEmployer: { name: text(input.previousEmployer?.name) },
  };
  const yearly = [
    'monthlyRent', 'ltaSpent', 'ppf', 'elss', 'lifeInsurance', 'tuitionFees', 'homeLoanPrincipal', 'sec80C', 'nps',
    'healthSelf', 'healthParents', 'educationLoan', 'homeLoanInterest', 'otherIncome',
  ];
  for (const key of yearly) {
    out[key] = amount(input[key], key) ?? 0;
  }
  for (const key of ['gross', 'exemptions', 'professionalTax', 'pf', 'tds']) {
    out.previousEmployer[key] = amount(input.previousEmployer?.[key], `Previous employer ${key}`) ?? 0;
  }
  assertClaimDetails(out);
  return out;
}

export function createPayrollRepository(driver) {
  async function getPayroll(employeeId, taxYear) {
    const employee = await driver.get('SELECT * FROM employees WHERE id = $1', [employeeId]);
    const person = employee || (await driver.get('SELECT * FROM users WHERE employee_id = $1', [employeeId]));
    if (!person) throw httpError(404, 'Employee not found.');
    const [row, profileRow] = await Promise.all([
      driver.get('SELECT * FROM payroll_records WHERE employee_id = $1 AND tax_year = $2', [employeeId, taxYear]),
      driver.get('SELECT profile_data FROM employee_profiles WHERE persona_key = $1', [employeeId]),
    ]);
    const bank = parseJsonSafe(profileRow?.profile_data, {})?.bank || {};
    return {
      employee: {
        id: employeeId,
        companyId: person.company_id || 'cmp-trusent',
        name: person.name,
        designation: person.designation,
        department: person.department,
        salaryMonthly: Number(person.salary_monthly || 0),
        joiningDate: person.joining_date || '',
        location: person.location || '',
        uan: text(bank.uan, 20),
        pan: PAN.test(text(bank.pan, 10).toUpperCase()) ? text(bank.pan, 10).toUpperCase() : '',
        bankName: text(bank.bankName, 80),
        bankEnding: String(bank.accountNumber || '').replace(/\D/g, '').slice(-4),
      },
      taxYear,
      salary: parseJsonSafe(row?.salary, null),
      declaration: parseJsonSafe(row?.declaration, null),
    };
  }

  async function savePart(employeeId, taxYear, column, value) {
    await getPayroll(employeeId, taxYear); // 404 for an unknown employee
    await driver.run(
      `INSERT INTO payroll_records (employee_id, tax_year, ${column}, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (employee_id, tax_year) DO UPDATE SET
         ${column} = EXCLUDED.${column},
         updated_at = CURRENT_TIMESTAMP`,
      [employeeId, taxYear, JSON.stringify(value)]
    );
    return getPayroll(employeeId, taxYear);
  }

  async function savePayrollSalary(employeeId, taxYear, input) {
    const salary = cleanSalary(input);
    const today = new Date();
    const currentTaxYear = today.getFullYear() - (today.getMonth() < 3 ? 1 : 0);
    await savePart(employeeId, taxYear, 'salary', salary);
    if (taxYear === currentTaxYear) {
      // Keeps the monthly salary on the employee record, used by the HR dashboard, in step.
      const gross = HEADS.reduce((total, key) => total + salary.structure[key], 0);
      await driver.run('UPDATE employees SET salary_monthly = $1 WHERE id = $2', [gross, employeeId]);
    }
    return getPayroll(employeeId, taxYear);
  }

  /** Only the employee signs. A change by HR removes the signature, until the employee has saved it again. */
  async function savePayrollDeclaration(person, employeeId, taxYear, input) {
    const declaration = cleanDeclaration(input);
    const own = person.employeeId === employeeId;
    const at = new Date().toISOString();
    const before = (await getPayroll(employeeId, taxYear)).declaration;
    declaration.signedAt = own ? at : '';
    declaration.signedBy = own ? person.name : '';
    declaration.history = [{ at, by: person.name, role: person.role, regime: declaration.regime }, ...(before?.history || [])].slice(0, HISTORY_LIMIT);
    return savePart(employeeId, taxYear, 'declaration', declaration);
  }

  return { getPayroll, savePayrollSalary, savePayrollDeclaration };
}
