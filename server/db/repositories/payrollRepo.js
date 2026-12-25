import { parseJsonSafe } from '../mappers.js';

const HEADS = ['basic', 'hra', 'other', 'food'];

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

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
    if (Object.keys(row).length) months[month] = row;
  }

  return {
    joiningDate,
    structure,
    months,
    pfBasis: oneOf(input.pfBasis, ['ceiling', 'full', 'none']),
    professionalTax: amount(input.professionalTax, 'Professional tax') ?? 0,
    perquisites: amount(input.perquisites, 'Perquisites') ?? 0,
  };
}

function cleanDeclaration(input = {}) {
  const pan = text(input.pan, 10).toUpperCase();
  if (pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) throw badRequest('PAN must look like ABCDE1234F.');

  const out = {
    regime: oneOf(input.regime, ['new', 'old']),
    pan,
    ageGroup: oneOf(input.ageGroup, ['below60', 'senior', 'superSenior']),
    rentCity: text(input.rentCity, 40),
    parentsSenior: Boolean(input.parentsSenior),
    hasPreviousEmployer: Boolean(input.hasPreviousEmployer),
    previousEmployer: { name: text(input.previousEmployer?.name) },
  };
  for (const key of ['monthlyRent', 'sec80C', 'nps', 'healthSelf', 'healthParents', 'educationLoan', 'homeLoanInterest', 'otherIncome']) {
    out[key] = amount(input[key], key) ?? 0;
  }
  for (const key of ['gross', 'exemptions', 'professionalTax', 'pf', 'tds']) {
    out.previousEmployer[key] = amount(input.previousEmployer?.[key], `Previous employer ${key}`) ?? 0;
  }
  return out;
}

export function createPayrollRepository(driver) {
  async function getPayroll(employeeId, taxYear) {
    const employee = await driver.get('SELECT * FROM employees WHERE id = $1', [employeeId]);
    const person = employee || (await driver.get('SELECT * FROM users WHERE employee_id = $1', [employeeId]));
    if (!person) {
      const err = new Error('Employee not found.');
      err.status = 404;
      throw err;
    }
    const row = await driver.get(
      'SELECT * FROM payroll_records WHERE employee_id = $1 AND tax_year = $2',
      [employeeId, taxYear]
    );
    return {
      employee: {
        id: employeeId,
        companyId: person.company_id || 'cmp-trusent',
        name: person.name,
        designation: person.designation,
        department: person.department,
        salaryMonthly: Number(person.salary_monthly || 0),
        joiningDate: person.joining_date || '',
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

  return {
    getPayroll,
    savePayrollSalary,
    savePayrollDeclaration: async (employeeId, taxYear, input) =>
      savePart(employeeId, taxYear, 'declaration', cleanDeclaration(input)),
  };
}
