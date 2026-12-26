import { httpError } from '../../utils/httpError.js';
import { isPdf, isPicture } from '../../utils/pictures.js';
import { parseJsonSafe } from '../mappers.js';

/** The claims of a tax declaration that need a proof. The same keys are in the client's payrollClaims.js. */
const CLAIM_KEYS = [
  'monthlyRent', 'ltaSpent', 'ppf', 'elss', 'lifeInsurance', 'tuitionFees', 'homeLoanPrincipal', 'sec80C',
  'nps', 'healthSelf', 'healthParents', 'homeLoanInterest', 'educationLoan',
];
/** The yearly tax certificate is kept beside the proofs. HR adds it, and nobody has to approve it. */
const CERTIFICATE = 'certificate';
const MAX_PICTURE = 900000;
const MAX_PDF = 2800000; // a PDF of 2 MB as text
const PAGE_SIZE = 500;

const COLUMNS = 'claim, file_name, amount, status, note, decided_by, decided_role, decided_at, uploaded_at';

const mapProof = (row) => ({
  claim: row.claim,
  fileName: row.file_name,
  amount: Number(row.amount),
  status: row.status,
  note: row.note,
  decidedBy: row.decided_by || '',
  decidedRole: row.decided_role || '',
  decidedAt: row.decided_at || '',
  uploadedAt: Number(row.uploaded_at),
});

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

function readFile(body) {
  if (!isPdf(body.file, MAX_PDF) && !isPicture(body.file, MAX_PICTURE)) {
    throw httpError(400, 'The file must be a PDF of up to 2 MB, or a JPG or PNG picture.');
  }
  return { file: body.file, fileName: text(body.fileName, 120) || 'file' };
}

function readAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1e10) throw httpError(400, 'Enter the amount shown on the proof.');
  return Math.round(amount);
}

export function createPayrollProofsRepository(driver) {
  const listPayrollProofs = async (employeeId, taxYear) =>
    (await driver.all(`SELECT ${COLUMNS} FROM payroll_proofs WHERE employee_id = $1 AND tax_year = $2 ORDER BY claim`, [employeeId, taxYear])).map(mapProof);

  async function getDeclaredAmount(employeeId, taxYear, claim) {
    if (!CLAIM_KEYS.includes(claim)) throw httpError(404, 'Claim not found.');
    const row = await driver.get('SELECT declaration FROM payroll_records WHERE employee_id = $1 AND tax_year = $2', [employeeId, taxYear]);
    return Number(parseJsonSafe(row?.declaration, null)?.[claim] || 0) * (claim === 'monthlyRent' ? 12 : 1);
  }

  const saveFile = (employeeId, taxYear, claim, { file, fileName, amount, status, person }) =>
    driver.run(
      `INSERT INTO payroll_proofs (employee_id, tax_year, claim, file_name, file, amount, status, note, decided_by, decided_role, decided_at, uploaded_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, '', $8, $9, $10, $11)
       ON CONFLICT (employee_id, tax_year, claim) DO UPDATE SET
         file_name = EXCLUDED.file_name, file = EXCLUDED.file, amount = EXCLUDED.amount, status = EXCLUDED.status, note = '',
         decided_by = EXCLUDED.decided_by, decided_role = EXCLUDED.decided_role, decided_at = EXCLUDED.decided_at, uploaded_at = EXCLUDED.uploaded_at`,
      [employeeId, taxYear, claim, fileName, file, amount, status, person?.name || null, person?.role || null, person ? new Date().toISOString() : null, Date.now()]
    );

  /** The employee's own proof. A new file replaces the old one and is checked again. */
  async function savePayrollProof(employeeId, taxYear, claim, body) {
    const declared = await getDeclaredAmount(employeeId, taxYear, claim);
    if (!declared) throw httpError(400, 'Add this claim to your tax declaration first.');
    const current = (await listPayrollProofs(employeeId, taxYear)).find((p) => p.claim === claim);
    if (current?.status === 'Approved' && current.amount >= declared) throw httpError(409, 'This claim is already fully approved.');
    await saveFile(employeeId, taxYear, claim, { ...readFile(body), amount: readAmount(body.amount), status: 'Pending' });
    return listPayrollProofs(employeeId, taxYear);
  }

  /** HR approves the claim, approves less of it, or sends it back with a reason. */
  async function decidePayrollProof(person, employeeId, taxYear, claim, body) {
    if (!['Approved', 'Rejected'].includes(body.status)) throw httpError(400, 'Decision is not valid.');
    const approved = body.status === 'Approved';
    const declared = await getDeclaredAmount(employeeId, taxYear, claim);
    const amount = approved ? readAmount(body.amount) : null;
    if (approved && amount > declared) throw httpError(400, 'The approved amount cannot be more than the declared amount.');
    const note = text(body.note, 300);
    if (!approved && !note) throw httpError(400, 'Write why you are sending it back.');
    // uploaded_at: a file that was replaced in the meantime has to be opened again.
    const row = await driver.get(
      `UPDATE payroll_proofs SET status = $1, amount = COALESCE($2, amount), note = $3, decided_by = $4, decided_role = $5, decided_at = $6
       WHERE employee_id = $7 AND tax_year = $8 AND claim = $9 AND uploaded_at = $10 RETURNING claim`,
      [body.status, amount, note, person.name, person.role, new Date().toISOString(), employeeId, taxYear, claim, Number(body.uploadedAt) || 0]
    );
    if (!row) throw httpError(409, 'The employee has changed this proof. Open it again.');
    return listPayrollProofs(employeeId, taxYear);
  }

  async function savePayrollCertificate(person, employeeId, taxYear, body) {
    await saveFile(employeeId, taxYear, CERTIFICATE, { ...readFile(body), amount: 0, status: 'Issued', person });
    return listPayrollProofs(employeeId, taxYear);
  }

  async function getPayrollFile(employeeId, taxYear, claim) {
    const row = await driver.get('SELECT file, file_name FROM payroll_proofs WHERE employee_id = $1 AND tax_year = $2 AND claim = $3', [employeeId, taxYear, claim]);
    if (!row) throw httpError(404, 'File not found.');
    return { file: row.file, fileName: row.file_name };
  }

  /** What the payroll report of HR needs, one part of the company at a time. No PAN, landlord or lender details leave the server. */
  async function getPayrollReport(companyId, taxYear, after) {
    const people = await driver.all(
      `SELECT e.id, e.name, e.department, e.salary_monthly, e.joining_date, r.salary, r.declaration,
         p.profile_data->'bank'->>'pan' AS profile_pan
       FROM employees e LEFT JOIN payroll_records r ON r.employee_id = e.id AND r.tax_year = $1
       LEFT JOIN employee_profiles p ON p.persona_key = e.id
       WHERE e.company_id = $2 AND e.id > $3 ORDER BY e.id LIMIT ${PAGE_SIZE}`,
      [taxYear, companyId, after]
    );
    const last = people.at(-1)?.id;
    const proofs = last
      ? await driver.all(
          `SELECT p.employee_id, p.claim, p.amount, p.status, p.uploaded_at FROM payroll_proofs p JOIN employees e ON e.id = p.employee_id
           WHERE p.tax_year = $1 AND e.company_id = $2 AND e.id > $3 AND e.id <= $4 AND p.claim <> '${CERTIFICATE}'`,
          [taxYear, companyId, after, last]
        )
      : [];
    const proofsOf = Map.groupBy(proofs, (p) => p.employee_id);
    return {
      employees: people.map((row) => {
        const declaration = parseJsonSafe(row.declaration, null);
        const hasPan = Boolean(declaration?.pan || row.profile_pan);
        if (declaration) {
          declaration.hasLandlordPan = Boolean(declaration.landlordPan);
          for (const key of ['pan', 'landlordName', 'landlordAddress', 'landlordPan', 'landlordRelation', 'lenderName', 'lenderPan', 'history']) delete declaration[key];
        }
        return {
          id: row.id,
          name: row.name,
          department: row.department,
          salaryMonthly: Number(row.salary_monthly || 0),
          joiningDate: row.joining_date || '',
          hasPan,
          salary: parseJsonSafe(row.salary, null),
          declaration,
          proofs: (proofsOf.get(row.id) || []).map((p) => ({ claim: p.claim, amount: Number(p.amount), status: p.status, uploadedAt: Number(p.uploaded_at) })),
        };
      }),
      next: people.length === PAGE_SIZE ? last : null,
    };
  }

  return { listPayrollProofs, savePayrollProof, decidePayrollProof, savePayrollCertificate, getPayrollFile, getPayrollReport };
}
