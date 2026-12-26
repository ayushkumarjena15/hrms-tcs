/**
 * What an employee can claim in the old regime, the proof each claim needs,
 * and the section and form numbers. These changed on 1 April 2026 with the Income Tax Act, 2025.
 */
const num = (value) => (Number(value) > 0 ? Number(value) : 0);

export const CLAIMS = [
  { key: 'monthlyRent', label: 'House rent', proof: 'Rent agreement and rent receipts' },
  { key: 'ltaSpent', label: 'Leave travel', proof: 'Tickets, boarding passes or invoices' },
  { key: 'ppf', label: 'Public Provident Fund (PPF)', proof: 'Passbook or deposit receipt' },
  { key: 'elss', label: 'Tax-saver mutual fund (ELSS)', proof: 'Account statement for this tax year' },
  { key: 'lifeInsurance', label: 'Life insurance premium', proof: 'Premium receipt' },
  { key: 'tuitionFees', label: 'Children’s tuition fees', proof: 'School fee receipt' },
  { key: 'homeLoanPrincipal', label: 'Home loan principal', proof: 'Certificate from the lender' },
  { key: 'sec80C', label: 'Other savings', proof: 'Receipt or statement' },
  { key: 'nps', label: 'Your own NPS', proof: 'NPS transaction statement' },
  { key: 'healthSelf', label: 'Health insurance: you and family', proof: 'Premium certificate' },
  { key: 'healthParents', label: 'Health insurance: parents', proof: 'Premium certificate' },
  { key: 'homeLoanInterest', label: 'Home loan interest', proof: 'Interest certificate from the lender' },
  { key: 'educationLoan', label: 'Education loan interest', proof: 'Interest certificate from the lender' },
];

/** These share one yearly limit, together with the employee's PF. */
export const SAVINGS_KEYS = ['ppf', 'elss', 'lifeInsurance', 'tuitionFees', 'homeLoanPrincipal', 'sec80C'];

/** From this tax year on, claims need an approved proof by January. */
export const PROOFS_FROM = 2026;
export const LANDLORD_PAN_ABOVE = 100000;

/** The yearly amount of a claim. Rent is entered per month. */
export const claimForYear = (declaration, key, months = 12) =>
  num(declaration?.[key]) * (key === 'monthlyRent' ? months : 1);

export const proofFor = (proofs, key) => proofs?.find((p) => p.claim === key);

/** The approved part of a claim: never more than what is declared. */
export function approvedAmount(declaration, proofs, key, months = 12) {
  const proof = proofFor(proofs, key);
  return proof?.status === 'Approved' ? Math.min(num(proof.amount), claimForYear(declaration, key, months)) : 0;
}

/** The same declaration with only the approved claims in it. */
export function onlyApproved(declaration, proofs, months = 12) {
  const next = { ...declaration };
  for (const { key } of CLAIMS) {
    const approved = approvedAmount(declaration, proofs, key, months);
    next[key] = key === 'monthlyRent' ? (months ? approved / months : 0) : approved;
  }
  return next;
}

/** From 1 January, payroll for January to March counts approved claims only. */
export const isProofStage = (taxYear, period, today = new Date()) =>
  taxYear >= PROOFS_FROM && period <= 3 && today >= new Date(taxYear + 1, 0, 1);

// Section of the 1961 Act -> section of the 2025 Act, used from tax year 2026-27.
const NEW_SECTIONS = {
  '10(13A)': 'Schedule III',
  '10(5)': 'Schedule III',
  '10(14)': 'Schedule III',
  16: '19',
  '24(b)': '22',
  '80C': '123',
  '80CCD(1B)': '124',
  '80CCD(2)': '124',
  '80D': '126',
  '80E': '129',
  '87A': '156',
};

export function sectionName(section, taxYear) {
  const name = taxYear >= 2026 ? NEW_SECTIONS[section] || section : section;
  return /^\d/.test(name) ? `Section ${name}` : name;
}

/** The tax forms of payroll. The first number is the one used from tax year 2026-27. */
export const TAX_FORMS = [
  { id: 'claims', now: '124', before: '12BB', title: 'Statement of claims by an employee', from: 'Employee to employer', when: 'Early in the year, then again with proofs' },
  { id: 'previous', now: '122', before: '12B', title: 'Pay and tax from a previous employer', from: 'Employee to employer', when: 'On joining' },
  { id: 'certificate', now: '130', before: '16', title: 'Certificate of tax deducted from salary', from: 'Employer to employee', when: 'By 15 June after the tax year' },
  { id: 'perquisites', now: '123', before: '12BA', title: 'Perquisites and other benefits', from: 'Employer to employee', when: 'With the yearly certificate' },
  { id: 'quarterly', now: '138', before: '24Q', title: 'Quarterly statement of tax on salaries', from: 'Employer to Income Tax Department', when: 'Every quarter' },
  { id: 'statement', now: '168', before: '26AS', title: 'Yearly tax statement, to check your TDS', from: 'Income Tax Department to employee', when: 'Online, any time' },
];

export const formNumber = (id, taxYear) => {
  const form = TAX_FORMS.find((f) => f.id === id);
  return taxYear >= 2026 ? form.now : form.before;
};
