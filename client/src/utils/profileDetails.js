// Example values that an earlier version of the profile page filled in for everybody. They are nobody's real details.
const OLD_EXAMPLES = new Set([
  '14-05-1998',
  '541289014829',
  'ABCPJ7412K',
  '101458293012',
  'GNGGN3622193000001042',
  '9811022334',
  'Ramesh Kumar Jena',
]);

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The value if somebody really entered it, otherwise an empty text. */
function entered(value) {
  const text = String(value ?? '').trim();
  return ['', '—', 'Not entered'].includes(text) || OLD_EXAMPLES.has(text) ? '' : text;
}

/** Formats ISO dates, timestamps, or DD-MM-YYYY strings into readable "DD MMM YYYY" (e.g. "13 Jun 2025"). */
export function formatJoinDate(value, fallback = 'Not entered') {
  const text = entered(value);
  if (!text) return fallback;

  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const [, yyyy, mm, dd] = isoMatch;
    const monthIdx = Number(mm) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${dd} ${MONTH_SHORT[monthIdx]} ${yyyy}`;
    }
  }

  const dmyMatch = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    const monthIdx = Number(mm) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${dd} ${MONTH_SHORT[monthIdx]} ${yyyy}`;
    }
  }

  return text;
}

/** Infers short badge type (PDF, IMG, ZIP, DOC) from an uploaded file name and MIME type. */
export function inferDocumentFileType(fileName = '', mimeType = '') {
  const name = String(fileName || '').toLowerCase();
  const mime = String(mimeType || '').toLowerCase();
  if (mime === 'application/pdf' || name.endsWith('.pdf')) return 'PDF';
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/.test(name)) return 'IMG';
  if (mime.includes('zip') || /\.(zip|rar|7z)$/.test(name)) return 'ZIP';
  if (/\.(docx?|txt|rtf|csv|xlsx?|pptx?)$/.test(name)) return 'DOC';
  return 'FILE';
}

/** Formats byte count into readable B / KB / MB text. */
export function formatDocumentSize(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${Math.max(1, n)} B`;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Formats an upload date label like "25 DEC, 2026". */
export function formatUploadDateLabel(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '25 DEC, 2026';
  const day = String(d.getDate()).padStart(2, '0');
  const mon = MONTH_SHORT[d.getMonth()].toUpperCase();
  return `${day} ${mon}, ${d.getFullYear()}`;
}

/** Resolves the employee's join date across profile overrides, directory row, demo metadata, and creation date. */
export function resolveJoinDate({ profile, employee, authUser, persona } = {}) {
  return (
    entered(profile?.dateOfJoining) ||
    entered(profile?.dojDisplay) ||
    entered(profile?.joiningDate) ||
    entered(employee?.joiningDate) ||
    entered(persona?.dateOfJoining) ||
    entered(persona?.dojDisplay) ||
    entered(persona?.joiningDate) ||
    entered(profile?.personal?.dateOfJoining) ||
    entered(employee?.createdAt) ||
    entered(authUser?.createdAt) ||
    ''
  );
}

export function getGeneralDetails(person) {
  return {
    name: entered(person.name),
    mobileDigits: entered(person.mobileDigits),
    gender: entered(person.gender),
    personalEmail: entered(person.personalEmail),
    email: entered(person.email),
    dobDisplay: entered(person.dobDisplay),
    fatherName: entered(person.fatherName),
    bloodGroup: entered(person.bloodGroup),
    aadhaarNumber: entered(person.aadhaarNumber),
    pan: entered(person.bank?.pan),
    uan: entered(person.bank?.uan),
    esicNumber: entered(person.esicNumber),
    pfNumber: entered(person.pfNumber),
    differentlyAbled: Boolean(person.differentlyAbled),
  };
}

export function getContactDetails(person) {
  const emergency = entered(person.emergencyPhone) || entered(person.emergencyNumber);
  return {
    emergencyPhone: emergency.replace(/\D/g, '').slice(-10),
    emergencyContactName: entered(person.emergencyContactName),
    sameAsPresent: false,
    presentAddress: { ...person.presentAddress },
    permanentAddress: { ...person.permanentAddress },
  };
}

/** Documents the person added. The Documents page used to save them under another name, together with sample entries. */
export function getPersonalDocuments(person) {
  return person.personalDocuments || (person.documents || []).filter((doc) => doc.fileType);
}

const isFullAddress = (address) => ['line1', 'city', 'state', 'pincode'].every((key) => entered(address[key]));
const hasItems = (list) => Array.isArray(list) && list.length > 0;

/**
 * How much of the saved profile is filled in. UAN, PF and ESIC numbers are not counted, because not everybody has them.
 * verifiedContact comes from the server, after the email code was entered.
 */
export function getProfileProgress(person, verifiedContact) {
  const general = getGeneralDetails(person);
  const contact = getContactDetails(person);
  const isVerified =
    Boolean(verifiedContact) &&
    verifiedContact.mobile === general.mobileDigits.replace(/\D/g, '').slice(-10) &&
    verifiedContact.email.toLowerCase() === general.personalEmail.toLowerCase();

  const sections = [
    {
      id: 'general',
      label: 'General',
      items: [
        ['Name', general.name],
        ['Gender', general.gender],
        ['Mobile number', general.mobileDigits],
        ['Personal email', general.personalEmail],
        ['Email OTP check', isVerified],
        ['Date of birth', general.dobDisplay],
        ["Father's name", general.fatherName],
        ['Blood group', general.bloodGroup],
        ['Aadhaar number', general.aadhaarNumber],
        ['PAN', general.pan],
      ],
    },
    {
      id: 'communication',
      label: 'Communication',
      items: [
        ['Emergency number', contact.emergencyPhone],
        ['Emergency contact name', contact.emergencyContactName],
        ['Present address', isFullAddress(contact.presentAddress)],
        ['Permanent address', isFullAddress(contact.permanentAddress)],
      ],
    },
    { id: 'education', label: 'Education', items: [['Education', hasItems(person.education)]] },
    { id: 'bank', label: 'Bank', items: [['Bank account', hasItems(person.bankAccounts)]] },
    { id: 'family', label: 'Family', items: [['Family member', hasItems(person.family)]] },
    { id: 'documents', label: 'Documents', items: [['Document', hasItems(getPersonalDocuments(person))]] },
  ].map(({ id, label, items }) => {
    const missing = items.filter(([, value]) => !value).map(([name]) => name);
    return { id, label, total: items.length, done: items.length - missing.length, missing };
  });

  const total = sections.reduce((sum, s) => sum + s.total, 0);
  const done = sections.reduce((sum, s) => sum + s.done, 0);
  return { sections, total, done, percent: Math.floor((done / total) * 100), missing: sections.flatMap((s) => s.missing) };
}
