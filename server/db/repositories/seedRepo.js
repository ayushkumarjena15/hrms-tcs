import { mapVerifiedContact } from './contactRepo.js';
import { DEMO_MODE } from '../../config.js';
import { hashPassword, verifyPassword } from '../../utils/auth.js';
import { exitApprovalSteps, exitStatus } from './requestsRepo.js';
import { OFFICIAL_HOLIDAYS } from '../officialHolidays.js';
import { httpError } from '../../utils/httpError.js';
import {
  getTodayDateKey,
  mapAnnouncementRow,
  mapEmployeeRow,
  mapHolidayRow,
  mapHrRequestRow,
  mapLeaveBalanceRow,
  mapLeaveRequestRow,
  mapLeaveRuleRow,
  mapNotificationRow,
  mapOffboardingRow,
  mapOnboardingRow,
  mapPolicyRow,
  mapAttendanceDays,
  mapPunchLogRow,
  mapPunchStateRow,
  mapRegularizationRow,
  mapReimbursementRow,
  mapUserRow,
  parseJsonSafe,
} from '../mappers.js';
import { visibleTo } from './accessRepo.js';
import {
  SEED_ANNOUNCEMENTS,
  SEED_COMPANIES,
  SEED_EMPLOYEES,
  SEED_EXTRA_COMPANY_DATA,
  SEED_HOLIDAYS,
  SEED_HR_REQUESTS,
  SEED_LEAVE_BALANCES,
  SEED_LEAVE_REQUESTS,
  SEED_LEAVE_RULES,
  SEED_NOTIFICATIONS,
  SEED_OFFBOARDING_REQUESTS,
  SEED_ONBOARDING_RECORDS,
  SEED_POLICIES,
  SEED_PUNCH_STATE,
  SEED_REIMBURSEMENTS,
  SEED_USERS,
} from '../seedData.js';
import { attachCompanyStats, resolveActiveCompanyForDriver } from './companyRepo.js';

/** Only HR sees who has acknowledged a policy. Others see just their own acknowledgement. */
export function policyFor(user, policy) {
  if (user.role === 'hr_admin' || user.role === 'super_admin') return policy;
  return { ...policy, acknowledgedBy: policy.acknowledgedBy.filter((id) => id === user.employeeId) };
}

export const DEFAULT_ATTENDANCE_CONFIG = {
  regularizationEnabled: true,
  allowSingle: true,
  allowMultiple: true,
  allowInterval: true,
  maxWindowHours: 48,
  requireManagerApproval: true,
  policyNote: 'Employees may regularize missed punches within 48 hours via Single, Multiple Dates, or Date Interval.',
  commandHistory: ['DEFAULT: Attendance regularization enabled (Single, Multiple, Interval, 48h window)'],
};

const ATTENDANCE_HISTORY_DAYS = 400;
const DEFAULT_SECURITY_CONFIG = {
  webDownloadAllowed: false,
  screenshotProtection: true,
  mobileOnlyDownloads: true,
  watermarkEnabled: true,
};

const SEED_REGULARIZATIONS = [
  {
    id: 'REG-201',
    employeeId: 'EMP1001',
    mode: 'single',
    modeLabel: 'Single Date',
    dates: ['2026-10-12'],
    summary: '12 Oct 2026',
    session: 'Full Day (10:00 AM - 06:00 PM)',
    reason: 'Biometric terminal offline at Lobby Gate B',
    status: 'Approved',
  },
];

// The sample HR requests and claims belong to this person.
const DEMO_EMPLOYEE_ID = 'EMP1001';

function buildProfileForUser(user) {
  const allSeedEmployees = [
    ...SEED_EMPLOYEES,
    ...Object.values(SEED_EXTRA_COMPANY_DATA).flatMap((bundle) => bundle.employees || []),
  ];
  const matchingEmp = allSeedEmployees.find((e) => e.id === user.employeeId) || SEED_EMPLOYEES[0];
  const seedJoiningDate =
    matchingEmp?.joiningDate ||
    (user.employeeId === 'HRADMIN' ? '2023-01-04' : user.employeeId === 'SUPERADMIN' ? '2020-01-01' : '2025-06-13');
  return {
    personal: {
      name: user.name,
      empId: user.employeeId,
      designation: user.designation,
      department: user.department,
      email: user.email,
      personalEmail: `${user.name.toLowerCase().replace(/[^a-z]+/g, '.')}@gmail.com`,
      phone: '+91 98765 43210',
      emergencyNumber: '+91 97762 76836',
      emergencyContact: 'Pragati Mishra (Spouse / Guardian)',
      bloodGroup: user.employeeId === 'EMP1001' ? 'O+' : user.employeeId === 'EMP1006' ? 'A+' : 'B+',
      gender: 'Male',
      dob: user.employeeId === 'EMP1006' ? '16-12-1988' : '14-08-1998',
      fatherName: 'Suresh Chandra',
      aadhaar: 'XXXX-XXXX-6160',
      pan: 'DAOPS2121D',
      uan: '100688733901',
      pfNumber: 'GNGGN3622193000001006',
      esicNumber: 'ESIC-2026-0912',
      location: matchingEmp.location,
      city: matchingEmp.city,
      employmentType: matchingEmp.employmentType,
      reportingManager: user.employeeId === 'EMP1006' ? 'Vikramaditya Mehta' : 'Arvind Mohanty',
      dateOfJoining: seedJoiningDate,
      presentAddress: 'Sector 56, Gurugram, Haryana - 122011',
      permanentAddress: 'Kalyan Vihar Phase II, Bhubaneswar, Odisha - 751001',
      education: [{ degree: 'B.Tech Computer Science', institution: 'NIT Rourkela', year: '2021', score: '8.7 CGPA' }],
    },
    bank: {
      bankName: 'AXIS BANK',
      accountNumber: '916010016933078',
      ifsc: 'UTIB0002321',
      branch: 'Sector 44 Cyberhub Branch',
      accountType: 'Salary Savings',
      status: 'Approved',
      isDefault: true,
    },
    family: [
      { name: 'Pragati Mishra', relation: 'Spouse', dob: '1997-04-12', contact: '+91 97762 76836', nominee: 'Yes (100% PF/Gratuity)', dependent: 'Yes' },
      { name: 'Suresh Chandra', relation: 'Father', dob: '1965-02-19', contact: '+91 94370 11223', nominee: 'Secondary', dependent: 'Yes' },
    ],
    documents: [
      { id: 'DOC-101', name: 'Appointment_Offer_Letter_Trusent.pdf', category: 'Official Documents', docType: 'Employment', uploadedOn: '13 Jun 2025', status: 'Verified', size: '420 KB', viewOnly: true },
      { id: 'DOC-102', name: 'PAN_Card_Verified_KYC.pdf', category: 'Personal Documents', docType: 'Tax & Identity', uploadedOn: '14 Jun 2025', status: 'Verified', size: '215 KB', viewOnly: true },
      { id: 'DOC-103', name: 'UAN_PF_Form11_Declaration.pdf', category: 'Official Documents', docType: 'Statutory PF', uploadedOn: '16 Jun 2025', status: 'Verified', size: '310 KB', viewOnly: true },
      { id: 'DOC-104', name: 'Aadhaar_Masked_KYC.pdf', category: 'Personal Documents', docType: 'Identity', uploadedOn: '14 Jun 2025', status: 'Verified', size: '280 KB', viewOnly: true },
    ],
  };
}

/** Adds the official holidays once per company. A holiday that HR deletes later does not come back. */
async function addOfficialHolidays(runner, companyId) {
  const marker = `${companyId}:officialHolidays2027`;
  if (await runner.get('SELECT key FROM app_settings WHERE key = $1', [marker])) return;

  // Dates that were wrong in the first version, only where nobody has changed them.
  for (const [id, name, oldDate, newDate, newMonth, newName] of [
    ['h-1', 'Diwali (Deepavali)', '20 Oct 2026', '08 Nov 2026', 'November', 'Diwali (Deepavali)'],
    ['h-7', 'Makar Sankranti / Pongal', '14 Jan 2027', '15 Jan 2027', 'January', 'Makara Sankranti'],
    ['h-9', 'Ganesh Chaturthi', '04 Sep 2026', '14 Sep 2026', 'September', 'Ganesh Chaturthi'],
  ]) {
    await runner.run(
      `UPDATE holidays SET holiday_date = $1, month_label = $2, name = $3
       WHERE id = $4 AND company_id = $5 AND name = $6 AND holiday_date = $7`,
      [newDate, newMonth, newName, id, companyId, name, oldDate]
    );
  }

  const existing = await runner.all('SELECT holiday_date, city FROM holidays WHERE company_id = $1', [companyId]);
  const taken = new Set(existing.map((h) => `${h.holiday_date}|${h.city}`));
  const offices = await runner.all('SELECT DISTINCT city FROM employees WHERE company_id = $1', [companyId]);
  const cities = new Set(['All Cities', ...offices.map((o) => o.city)]);
  if (companyId === 'cmp-trusent') ['Gurugram', 'Bengaluru', 'Mumbai'].forEach((city) => cities.add(city));

  const rows = OFFICIAL_HOLIDAYS.filter((h) => cities.has(h.city) && !taken.has(`${h.date}|${h.city}`)).map((h) => [
    `${companyId}-${h.id}`, companyId, h.name, h.date, h.month, h.city, h.type, h.govtClause, h.icon,
  ]);
  const places = rows.map((row, r) => `(${row.map((_, c) => `$${r * row.length + c + 1}`).join(', ')})`);
  await runner.run(
    `INSERT INTO holidays (id, company_id, name, holiday_date, month_label, city, holiday_type, govt_clause, icon_key)
     VALUES ${places.join(', ')} ON CONFLICT (id) DO NOTHING`,
    rows.flat()
  );
  await runner.run('INSERT INTO app_settings (key, company_id, value) VALUES ($1, $2, $3) ON CONFLICT (key) DO NOTHING', [
    marker,
    companyId,
    JSON.stringify(true),
  ]);
}

/** Leave rules, holidays and settings that every new company database starts with. */
export async function seedCompanyDefaults(runner, companyId = 'cmp-trusent') {
  for (const rule of SEED_LEAVE_RULES) {
    const ruleId = companyId === 'cmp-trusent' ? rule.id : `${companyId}-${rule.id}`;
    await runner.run(
      `INSERT INTO leave_rules (
         id, company_id, code, leave_type, accrual_frequency, annual_quota, accrual_basis,
         sick_leave_rule, max_accumulation, auto_lapse, carry_forward_limit,
         encashment_limit, labour_category, employment_type, hierarchy_tier, govt_clause, state_name
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
      [
        ruleId,
        companyId,
        rule.code,
        rule.leaveType,
        rule.accrualFrequency,
        rule.annualQuota,
        rule.accrualBasis,
        rule.sickLeaveRule,
        rule.maxAccumulation,
        rule.autoLapse,
        rule.carryForwardLimit,
        rule.encashmentLimit,
        rule.labourCategory,
        rule.employmentType,
        rule.hierarchyTier,
        rule.govtClause,
        rule.stateName,
      ]
    );
  }

  await runner.run(
    `INSERT INTO app_settings (key, company_id, value) VALUES ($1, $2, $3)
     ON CONFLICT (key) DO NOTHING`,
    [`${companyId}:attendanceConfig`, companyId, JSON.stringify(DEFAULT_ATTENDANCE_CONFIG)]
  );
  await runner.run(
    `INSERT INTO app_settings (key, company_id, value) VALUES ($1, $2, $3)
     ON CONFLICT (key) DO NOTHING`,
    [`${companyId}:securityConfig`, companyId, JSON.stringify(DEFAULT_SECURITY_CONFIG)]
  );
  await addOfficialHolidays(runner, companyId);
}

async function insertCompanyRecord(runner, company) {
  await runner.run(
    `INSERT INTO companies (id, code, name, legal_name, short_name, tagline, shift, website, office_address, location, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     ON CONFLICT (id) DO NOTHING`,
    [
      company.id,
      company.code,
      company.name,
      company.legalName,
      company.shortName,
      company.tagline,
      company.shift,
      company.website,
      company.officeAddress,
      company.location,
      Boolean(company.isActive ?? true),
    ]
  );
}

async function seedExtraCompanyBundle(runner, companyId, bundle) {
  for (const emp of bundle.employees || []) {
    await runner.run(
      `INSERT INTO employees (id, company_id, name, designation, department, location, city, employment_type, reporting_manager_id, email, status, check_in, salary_monthly, joining_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        emp.id,
        companyId,
        emp.name,
        emp.designation,
        emp.department,
        emp.location,
        emp.city,
        emp.employmentType,
        emp.reportingManagerId,
        emp.email,
        emp.status,
        emp.checkIn,
        emp.salaryMonthly,
        emp.joiningDate || null,
      ]
    );
  }

  for (const bal of bundle.leaveBalances || []) {
    await runner.run(
      `INSERT INTO leave_balances (id, company_id, type, code, used, total, carry_forward, lapsed, color)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [bal.id, companyId, bal.type, bal.code, bal.used, bal.total, bal.carryForward, bal.lapsed, bal.color]
    );
  }

  for (const holiday of bundle.holidays || []) {
    await runner.run(
      `INSERT INTO holidays (id, company_id, name, holiday_date, month_label, city, holiday_type, govt_clause, icon_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [holiday.id, companyId, holiday.name, holiday.date, holiday.month, holiday.city, holiday.type, holiday.govtClause, holiday.icon]
    );
  }

  for (const lv of bundle.leaveRequests || []) {
    await runner.run(
      `INSERT INTO leave_requests (id, company_id, employee, type, from_date, to_date, days, reason, approver_chain, is_proxy, status, applied_on, employee_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [lv.id, companyId, lv.employee, lv.type, lv.from, lv.to, lv.days, lv.reason, lv.approverChain, Boolean(lv.isProxy), lv.status, lv.appliedOn, lv.employeeId]
    );
  }

  for (const reqItem of bundle.hrRequests || []) {
    await runner.run(
      `INSERT INTO hr_requests (id, company_id, category, subject, details, priority, status, created_at_label, employee_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [reqItem.id, companyId, reqItem.category, reqItem.subject, reqItem.details || '', reqItem.priority, reqItem.status, reqItem.createdAt, reqItem.employeeId]
    );
  }

  for (const reimb of bundle.reimbursements || []) {
    await runner.run(
      `INSERT INTO reimbursements (id, company_id, title, category, purpose, travel_city, travel_dates, amount, expense_date, status, employee_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [reimb.id, companyId, reimb.title, reimb.category, reimb.purpose || '', reimb.travelCity || '', reimb.travelDates || '', reimb.amount, reimb.date, reimb.status, reimb.employeeId]
    );
  }

  for (const ob of bundle.onboardingRecords || []) {
    await runner.run(
      `INSERT INTO onboarding_records (
         id, company_id, employee_name, email, designation, department, city, joining_date,
         mail_draft_sent, mail_subject, mail_body, documents_uploaded, digital_signed,
         declaration_accepted, nomination_status, insurance_status, uan_number, pf_number, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
      [ob.id, companyId, ob.employeeName, ob.email, ob.designation, ob.department, ob.city, ob.joiningDate, ob.mailDraftSent, ob.mailSubject, ob.mailBody, ob.documentsUploaded, ob.digitalSigned, ob.declarationAccepted, ob.nominationStatus, ob.insuranceStatus, ob.uanNumber, ob.pfNumber, ob.status]
    );
  }

  for (const notice of bundle.announcements || []) {
    await runner.run(
      `INSERT INTO announcements (id, company_id, title, tag, body, notice_date)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [notice.id, companyId, notice.title, notice.tag, notice.body, notice.date]
    );
  }

  for (const pol of bundle.policies || []) {
    await runner.run(
      `INSERT INTO policies (id, company_id, title, category, icon_key, is_new, updated_label, summary, pdf_name, points, acknowledged_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [pol.id, companyId, pol.title, pol.category, pol.iconKey, Boolean(pol.isNew), pol.updated, pol.summary, pol.pdfName || '', JSON.stringify(pol.points || []), JSON.stringify(pol.acknowledgedBy || [])]
    );
  }

  for (const notif of bundle.notifications || []) {
    await runner.run(
      `INSERT INTO notifications (id, company_id, title, time_label, unread)
       VALUES ($1, $2, $3, $4, $5)`,
      [notif.id, companyId, notif.title, notif.time, Boolean(notif.unread)]
    );
  }

  await seedCompanyDefaults(runner, companyId);
}

const hashDemoPasswords = () => Promise.all(SEED_USERS.map((user) => hashPassword(user.password)));

async function seedDemoData(runner, passwordHashes) {
  for (const company of SEED_COMPANIES) {
    await insertCompanyRecord(runner, company);
  }

  for (const [i, user] of SEED_USERS.entries()) {
    const cid = user.role === 'super_admin' ? null : user.companyId || 'cmp-trusent';
    await runner.run(
      `INSERT INTO users (id, company_id, employee_id, email, name, role, designation, department, password_hash, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [user.id, cid, user.employeeId, user.email.toLowerCase(), user.name, user.role, user.designation, user.department, passwordHashes[i], true]
    );
  }

  for (const emp of SEED_EMPLOYEES) {
    await runner.run(
      `INSERT INTO employees (id, company_id, name, designation, department, location, city, employment_type, reporting_manager_id, email, status, check_in, salary_monthly, joining_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        emp.id,
        'cmp-trusent',
        emp.name,
        emp.designation,
        emp.department,
        emp.location,
        emp.city,
        emp.employmentType,
        emp.reportingManagerId,
        emp.email,
        emp.status,
        emp.checkIn,
        emp.salaryMonthly,
        emp.joiningDate || null,
      ]
    );
  }

  for (const user of SEED_USERS) {
    if (user.employeeId === 'EMP1002') continue;
    await runner.run(
      `INSERT INTO employee_profiles (persona_key, employee_id, profile_data)
       VALUES ($1, $2, $3)`,
      [user.employeeId, user.employeeId, JSON.stringify(buildProfileForUser(user))]
    );
  }

  const seedToday = getTodayDateKey(0);
  const seedYesterday = getTodayDateKey(-1);
  const seedTwoDaysAgo = getTodayDateKey(-2);

  await runner.run(
    `INSERT INTO punch_state (employee_id, is_checked_in, check_in_time, check_out_time, total_hours, last_punch_out, punch_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      SEED_PUNCH_STATE.employeeId,
      SEED_PUNCH_STATE.isCheckedIn,
      SEED_PUNCH_STATE.checkInTime,
      SEED_PUNCH_STATE.checkOutTime,
      SEED_PUNCH_STATE.totalHours,
      SEED_PUNCH_STATE.lastPunchOut,
      seedToday,
    ]
  );

  const seedLogs = [
    ['EMP1001', 'Check-In', '09:20 AM', 'Gurugram Office', seedTwoDaysAgo],
    ['EMP1001', 'Check-Out', '06:18 PM', 'Gurugram Office', seedTwoDaysAgo],
    ['EMP1001', 'Check-In', '09:12 AM', 'Gurugram Office', seedYesterday],
    ['EMP1001', 'Check-Out', '06:31 PM', 'Gurugram Office', seedYesterday],
    ['EMP1001', 'Check-In', SEED_PUNCH_STATE.checkInTime, 'Gurugram Office', seedToday],
  ];
  for (const logRow of seedLogs) {
    await runner.run(
      `INSERT INTO punch_logs (employee_id, action, event_time, work_location, punch_date)
       VALUES ($1, $2, $3, $4, $5)`,
      logRow
    );
  }

  for (const reg of SEED_REGULARIZATIONS) {
    await runner.run(
      `INSERT INTO attendance_regularizations (id, employee_id, mode, mode_label, dates, summary, session, reason, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [reg.id, reg.employeeId, reg.mode, reg.modeLabel, JSON.stringify(reg.dates), reg.summary, reg.session, reg.reason, reg.status]
    );
  }

  for (const bal of SEED_LEAVE_BALANCES) {
    await runner.run(
      `INSERT INTO leave_balances (id, type, code, used, total, carry_forward, lapsed, color)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [bal.id, bal.type, bal.code, bal.used, bal.total, bal.carryForward, bal.lapsed, bal.color]
    );
  }

  for (const holiday of SEED_HOLIDAYS) {
    await runner.run(
      `INSERT INTO holidays (id, name, holiday_date, month_label, city, holiday_type, govt_clause, icon_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [holiday.id, holiday.name, holiday.date, holiday.month, holiday.city, holiday.type, holiday.govtClause, holiday.icon]
    );
  }

  for (const leaveReq of SEED_LEAVE_REQUESTS) {
    await runner.run(
      `INSERT INTO leave_requests (id, employee, type, from_date, to_date, days, reason, approver_chain, is_proxy, status, applied_on, employee_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        leaveReq.id,
        leaveReq.employee,
        leaveReq.type,
        leaveReq.from,
        leaveReq.to,
        leaveReq.days,
        leaveReq.reason,
        leaveReq.approverChain,
        Boolean(leaveReq.isProxy),
        leaveReq.status,
        leaveReq.appliedOn,
        SEED_EMPLOYEES.find((e) => e.name === leaveReq.employee)?.id || null,
      ]
    );
  }

  for (const reqItem of SEED_HR_REQUESTS) {
    await runner.run(
      `INSERT INTO hr_requests (id, category, subject, details, priority, status, created_at_label, employee_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [reqItem.id, reqItem.category, reqItem.subject, reqItem.details || '', reqItem.priority, reqItem.status, reqItem.createdAt, DEMO_EMPLOYEE_ID]
    );
  }

  for (const reimb of SEED_REIMBURSEMENTS) {
    await runner.run(
      `INSERT INTO reimbursements (id, title, category, purpose, travel_city, travel_dates, amount, expense_date, status, employee_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        reimb.id,
        reimb.title,
        reimb.category,
        reimb.purpose || '',
        reimb.travelCity || '',
        reimb.travelDates || '',
        reimb.amount,
        reimb.date,
        reimb.status,
        DEMO_EMPLOYEE_ID,
      ]
    );
  }

  for (const ob of SEED_ONBOARDING_RECORDS) {
    await runner.run(
      `INSERT INTO onboarding_records (
         id, employee_name, email, designation, department, city, joining_date,
         mail_draft_sent, mail_subject, mail_body, documents_uploaded, digital_signed,
         declaration_accepted, nomination_status, insurance_status, uan_number, pf_number, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
      [
        ob.id,
        ob.employeeName,
        ob.email,
        ob.designation,
        ob.department,
        ob.city,
        ob.joiningDate,
        ob.mailDraftSent,
        ob.mailSubject,
        ob.mailBody,
        ob.documentsUploaded,
        ob.digitalSigned,
        ob.declarationAccepted,
        ob.nominationStatus,
        ob.insuranceStatus,
        ob.uanNumber,
        ob.pfNumber,
        ob.status,
      ]
    );
  }

  for (const off of SEED_OFFBOARDING_REQUESTS) {
    await runner.run(
      `INSERT INTO offboarding_requests (
         id, employee_id, employee_name, resignation_date, last_working_day, notice_days,
         reason, handover_notes, approvals, checklist, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        off.id,
        off.employeeId,
        off.employeeName,
        off.resignationDate,
        off.lastWorkingDay,
        off.noticeDays,
        off.reason,
        off.handoverNotes,
        JSON.stringify(off.approvals),
        JSON.stringify(off.checklist),
        off.status,
      ]
    );
  }

  for (const notice of SEED_ANNOUNCEMENTS) {
    await runner.run(
      `INSERT INTO announcements (id, title, tag, body, notice_date)
       VALUES ($1, $2, $3, $4, $5)`,
      [notice.id, notice.title, notice.tag, notice.body, notice.date]
    );
  }

  for (const pol of SEED_POLICIES) {
    await runner.run(
      `INSERT INTO policies (id, title, category, icon_key, is_new, updated_label, summary, pdf_name, points, acknowledged_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        pol.id,
        pol.title,
        pol.category,
        pol.iconKey,
        Boolean(pol.isNew),
        pol.updated,
        pol.summary,
        pol.pdfName || '',
        JSON.stringify(pol.points || []),
        JSON.stringify(pol.acknowledgedBy || []),
      ]
    );
  }

  for (const notif of SEED_NOTIFICATIONS) {
    await runner.run(
      `INSERT INTO notifications (id, title, time_label, unread)
       VALUES ($1, $2, $3, $4)`,
      [notif.id, notif.title, notif.time, Boolean(notif.unread)]
    );
  }

  await seedCompanyDefaults(runner, 'cmp-trusent');

  for (const [cmpId, bundle] of Object.entries(SEED_EXTRA_COMPANY_DATA)) {
    await seedExtraCompanyBundle(runner, cmpId, bundle);
  }
}

export function createSeedRepository(driver) {
  async function getDbStatus() {
    const meta = await driver.getMeta();
    const [
      usersCount,
      empCount,
      rulesCount,
      holCount,
      leaveCount,
      hrCount,
      reimbCount,
      onbCount,
      offCount,
      polCount,
    ] = await Promise.all([
      driver.get('SELECT COUNT(*) AS count FROM users'),
      driver.get('SELECT COUNT(*) AS count FROM employees'),
      driver.get('SELECT COUNT(*) AS count FROM leave_rules'),
      driver.get('SELECT COUNT(*) AS count FROM holidays'),
      driver.get('SELECT COUNT(*) AS count FROM leave_requests'),
      driver.get('SELECT COUNT(*) AS count FROM hr_requests'),
      driver.get('SELECT COUNT(*) AS count FROM reimbursements'),
      driver.get('SELECT COUNT(*) AS count FROM onboarding_records'),
      driver.get('SELECT COUNT(*) AS count FROM offboarding_requests'),
      driver.get('SELECT COUNT(*) AS count FROM policies'),
    ]);

    return {
      connected: true,
      ...meta,
      counts: {
        users: Number(usersCount?.count || 0),
        employees: Number(empCount?.count || 0),
        leaveRules: Number(rulesCount?.count || 0),
        holidays: Number(holCount?.count || 0),
        leaveRequests: Number(leaveCount?.count || 0),
        hrRequests: Number(hrCount?.count || 0),
        reimbursements: Number(reimbCount?.count || 0),
        onboardingRecords: Number(onbCount?.count || 0),
        offboardingRequests: Number(offCount?.count || 0),
        policies: Number(polCount?.count || 0),
      },
    };
  }

  /** Prepares an empty database, and gives records saved by older versions an owner. */
  async function prepareData() {
    const users = await driver.get('SELECT COUNT(*) AS count FROM users');
    const rules = await driver.get('SELECT COUNT(*) AS count FROM leave_rules');
    if (Number(users.count) === 0 && Number(rules.count) === 0) {
      const passwordHashes = DEMO_MODE ? await hashDemoPasswords() : [];
      await driver.tx(async (runner) => {
        if (!DEMO_MODE) {
          await insertCompanyRecord(runner, SEED_COMPANIES[0]);
          await seedCompanyDefaults(runner, 'cmp-trusent');
          for (const bal of SEED_LEAVE_BALANCES) {
            await runner.run(
              'INSERT INTO leave_balances (id, company_id, type, code, used, total, color) VALUES ($1, $2, $3, $4, 0, $5, $6)',
              [bal.id, 'cmp-trusent', bal.type, bal.code, bal.total, bal.color]
            );
          }
          return;
        }
        await seedDemoData(runner, passwordHashes);
      });
    }
    if (!DEMO_MODE) await assertNoDemoAccounts();
    await ensureMultiCompanyUpgraded();
    await ensureDefaultLeaveTypesPresent();
    await giveOldRecordsAnOwner();
    await removeSuperAdminExitStep();
    for (const { id } of await driver.all('SELECT id FROM companies')) {
      await driver.tx((runner) => addOfficialHolidays(runner, id));
    }
  }

  /** Exits used to need a third approval from the Super Admin. Open ones no longer wait for it. */
  async function removeSuperAdminExitStep() {
    await driver.tx(async (runner) => {
      const open = await runner.all("SELECT * FROM offboarding_requests WHERE status LIKE 'Pending%'");
      for (const request of open.map(mapOffboardingRow)) {
        if (!request.approvals.some((step) => step.roleKey === 'super_admin')) continue;
        const [first] = await exitApprovalSteps(runner, request.employeeId);
        const approvals = request.approvals
          .filter((step) => step.roleKey !== 'super_admin')
          .map((step) => (step.level === 1 && step.status === 'Pending' ? first : step));
        await runner.run('UPDATE offboarding_requests SET approvals = $1, status = $2 WHERE id = $3', [
          JSON.stringify(approvals),
          exitStatus(approvals),
          request.id,
        ]);
      }
    });
  }

  async function ensureDefaultLeaveTypesPresent() {
    const companies = await driver.all('SELECT id FROM companies');
    if (companies.length === 0) return;

    await driver.tx(async (runner) => {
      // Remove Earned Leave defaults and standardize OTH label to 'Other'.
      await runner.run("DELETE FROM leave_balances WHERE code = 'EL' OR id = 'el' OR id LIKE '%-el'");
      await runner.run("DELETE FROM leave_rules WHERE code IN ('EL', 'EL-W')");
      await runner.run("UPDATE leave_balances SET type = 'Other' WHERE code = 'OTH' AND type = 'Others'");
      await runner.run("UPDATE leave_rules SET leave_type = 'Other' WHERE code = 'OTH' AND leave_type = 'Others'");
      await runner.run("UPDATE leave_requests SET type = 'Other' WHERE type = 'Earned Leave'");

      for (const { id: cmpId } of companies) {
        const existingBals = await runner.all('SELECT code FROM leave_balances WHERE company_id = $1', [cmpId]);
        const balCodes = new Set(existingBals.map((b) => String(b.code || '').toUpperCase()));
        for (const bal of SEED_LEAVE_BALANCES) {
          if (balCodes.has(bal.code.toUpperCase())) continue;
          const balId = cmpId === 'cmp-trusent' ? bal.id : `${cmpId}-${bal.id}`;
          await runner.run(
            `INSERT INTO leave_balances (id, company_id, type, code, used, total, carry_forward, lapsed, color)
             VALUES ($1, $2, $3, $4, 0, $5, 0, 0, $6) ON CONFLICT (id) DO NOTHING`,
            [balId, cmpId, bal.type, bal.code, bal.total, bal.color]
          );
        }

        const existingRules = await runner.all('SELECT code FROM leave_rules WHERE company_id = $1', [cmpId]);
        const ruleCodes = new Set(existingRules.map((r) => String(r.code || '').toUpperCase()));
        for (const rule of SEED_LEAVE_RULES) {
          if (ruleCodes.has(rule.code.toUpperCase())) continue;
          const ruleId = cmpId === 'cmp-trusent' ? rule.id : `${cmpId}-${rule.id}`;
          await runner.run(
            `INSERT INTO leave_rules (
               id, company_id, code, leave_type, accrual_frequency, annual_quota, accrual_basis,
               sick_leave_rule, max_accumulation, auto_lapse, carry_forward_limit,
               encashment_limit, labour_category, employment_type, hierarchy_tier, govt_clause, state_name
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
             ON CONFLICT (id) DO NOTHING`,
            [
              ruleId,
              cmpId,
              rule.code,
              rule.leaveType,
              rule.accrualFrequency,
              rule.annualQuota,
              rule.accrualBasis,
              rule.sickLeaveRule,
              rule.maxAccumulation,
              rule.autoLapse,
              rule.carryForwardLimit,
              rule.encashmentLimit,
              rule.labourCategory,
              rule.employmentType,
              rule.hierarchyTier,
              rule.govtClause,
              rule.stateName,
            ]
          );
        }
      }
    });
  }

  async function ensureMultiCompanyUpgraded() {
    const cmpCount = await driver.get('SELECT COUNT(*) AS count FROM companies');
    if (Number(cmpCount.count) > 0) return;

    const extraPasswordHashes = DEMO_MODE ? await hashDemoPasswords() : [];
    await driver.tx(async (runner) => {
      await runner.run("UPDATE users SET company_id = NULL WHERE role = 'super_admin'");
      await runner.run("UPDATE users SET company_id = 'cmp-trusent' WHERE role != 'super_admin' AND company_id IS NULL");

      for (const settingKey of ['attendanceConfig', 'leaveApprovalStages', 'securityConfig']) {
        const legacy = await runner.get('SELECT value FROM app_settings WHERE key = $1', [settingKey]);
        if (legacy) {
          await runner.run(
            `INSERT INTO app_settings (key, company_id, value) VALUES ($1, $2, $3) ON CONFLICT (key) DO NOTHING`,
            [`cmp-trusent:${settingKey}`, 'cmp-trusent', legacy.value]
          );
        }
      }

      if (!DEMO_MODE) {
        await insertCompanyRecord(runner, SEED_COMPANIES[0]);
        return;
      }

      for (const company of SEED_COMPANIES) {
        await insertCompanyRecord(runner, company);
      }

      for (const [i, user] of SEED_USERS.entries()) {
        if (!user.companyId || user.companyId === 'cmp-trusent') continue;
        const exists = await runner.get('SELECT id FROM users WHERE LOWER(email) = $1 OR employee_id = $2', [
          user.email.toLowerCase(),
          user.employeeId,
        ]);
        if (!exists) {
          await runner.run(
            `INSERT INTO users (id, company_id, employee_id, email, name, role, designation, department, password_hash, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [user.id, user.companyId, user.employeeId, user.email.toLowerCase(), user.name, user.role, user.designation, user.department, extraPasswordHashes[i], true]
          );
          await runner.run(
            `INSERT INTO employee_profiles (persona_key, employee_id, profile_data)
             VALUES ($1, $2, $3) ON CONFLICT (persona_key) DO NOTHING`,
            [user.employeeId, user.employeeId, JSON.stringify(buildProfileForUser(user))]
          );
        }
      }

      for (const [cmpId, bundle] of Object.entries(SEED_EXTRA_COMPANY_DATA)) {
        const countRow = await runner.get('SELECT COUNT(*) AS count FROM employees WHERE company_id = $1', [cmpId]);
        if (Number(countRow.count) === 0) {
          await seedExtraCompanyBundle(runner, cmpId, bundle);
        }
      }

      const seededAll = [
        ...SEED_EMPLOYEES,
        ...Object.values(SEED_EXTRA_COMPANY_DATA).flatMap((bundle) => bundle.employees || []),
      ];
      for (const emp of seededAll) {
        if (emp.joiningDate) {
          await runner.run('UPDATE employees SET joining_date = $1 WHERE id = $2 AND joining_date IS NULL', [
            emp.joiningDate,
            emp.id,
          ]);
        }
      }
    });
  }

  async function assertNoDemoAccounts() {
    for (const user of SEED_USERS) {
      const row = await driver.get('SELECT password_hash, is_active FROM users WHERE LOWER(email) = $1', [user.email]);
      if (row?.is_active && (await verifyPassword(user.password, row.password_hash))) {
        throw new Error(
          'This database has demo accounts with known passwords. Use a new, empty database for the live site, or set DEMO_MODE=true for testing.'
        );
      }
    }
  }

  async function giveOldRecordsAnOwner() {
    await driver.tx(async (runner) => {
      // Profiles used to be saved per role, not per person.
      const roles = ['employee', 'manager', 'hr_admin', 'super_admin'];
      const old = await runner.all(
        `SELECT p.persona_key, p.employee_id, u.role FROM employee_profiles p
         LEFT JOIN users u ON u.employee_id = p.employee_id
         WHERE p.persona_key IN ($1, $2, $3, $4)`,
        roles
      );
      old.sort((a, b) => Number(b.persona_key === b.role) - Number(a.persona_key === a.role));
      for (const row of old) {
        const own = await runner.get('SELECT persona_key FROM employee_profiles WHERE persona_key = $1', [row.employee_id]);
        if (!own) {
          await runner.run('UPDATE employee_profiles SET persona_key = $1 WHERE persona_key = $2', [
            row.employee_id,
            row.persona_key,
          ]);
        }
      }
      // Leave requests held only a name. Link them when exactly one employee has that name.
      await runner.run(
        `UPDATE leave_requests SET employee_id = (SELECT MIN(e.id) FROM employees e WHERE e.name = leave_requests.employee)
         WHERE employee_id IS NULL
           AND (SELECT COUNT(*) FROM employees e WHERE e.name = leave_requests.employee) = 1`
      );
      if (DEMO_MODE) {
        for (const item of SEED_HR_REQUESTS) {
          await runner.run('UPDATE hr_requests SET employee_id = $1 WHERE id = $2 AND employee_id IS NULL', [DEMO_EMPLOYEE_ID, item.id]);
        }
        for (const item of SEED_REIMBURSEMENTS) {
          await runner.run('UPDATE reimbursements SET employee_id = $1 WHERE id = $2 AND employee_id IS NULL', [DEMO_EMPLOYEE_ID, item.id]);
        }
      }
    });
  }

  async function resetAndReseed() {
    if (!DEMO_MODE) throw httpError(403, 'The database can only be reset in demo mode.');
    const passwordHashes = await hashDemoPasswords();
    await driver.tx(async (runner) => {
      const tables = [
        'payroll_records',
        'app_settings',
        'notifications',
        'policies',
        'announcements',
        'offboarding_requests',
        'onboarding_records',
        'reimbursements',
        'hr_requests',
        'leave_requests',
        'holidays',
        'leave_rules',
        'leave_balances',
        'attendance_regularizations',
        'punch_logs',
        'punch_state',
        'employee_profiles',
        'contact_verifications',
        'support_tickets',
        'employees',
        'users',
        'companies',
      ];
      for (const tbl of tables) {
        await runner.run(`DELETE FROM ${tbl}`);
      }
      await seedDemoData(runner, passwordHashes);
    });
  }

  /** Everything the portal needs after sign-in, limited to what this person and company may see. */
  async function getBootstrap(user, requestedCompanyId) {
    const { activeCompany, activeCompanyId, companies } = await resolveActiveCompanyForDriver(
      driver,
      user,
      requestedCompanyId
    );
    const companyList =
      user.role === 'super_admin' ? await attachCompanyStats(driver, companies) : companies;
    const isAdmin = user.role === 'hr_admin' || user.role === 'super_admin';
    const isManager = user.role === 'manager';
    const own = [user.employeeId];
    const { where, params } = visibleTo(user, activeCompanyId);
    const visible = (table, extra = '') =>
      driver.all(`SELECT * FROM ${table} WHERE ${where} ${extra} ORDER BY created_at DESC, id DESC`, params);

    const [
      userRows,
      employeeRows,
      profileRow,
      contactRow,
      punchRow,
      punchLogRows,
      attendanceRows,
      teamPunchRows,
      regRows,
      balanceRows,
      leaveRuleRows,
      holidayRows,
      leaveReqRows,
      hrReqRows,
      reimbRows,
      onbRows,
      offRows,
      annRows,
      policyRows,
      notifRows,
      settingRows,
      legacySettingRows,
      dbStatus,
    ] = await Promise.all([
      user.role === 'super_admin'
        ? driver.all("SELECT * FROM users WHERE company_id = $1 OR role = 'super_admin' ORDER BY id ASC", [
            activeCompanyId,
          ])
        : isAdmin
        ? driver.all('SELECT * FROM users WHERE company_id = $1 ORDER BY id ASC', [activeCompanyId])
        : [],
      driver.all('SELECT * FROM employees WHERE company_id = $1 ORDER BY id ASC', [activeCompanyId]),
      driver.get('SELECT profile_data FROM employee_profiles WHERE persona_key = $1', own),
      driver.get('SELECT verified_mobile, verified_email, verified_at FROM contact_verifications WHERE employee_id = $1', own),
      driver.get('SELECT * FROM punch_state WHERE employee_id = $1', own),
      driver.all(
        "SELECT * FROM punch_logs WHERE employee_id = $1 ORDER BY COALESCE(punch_date, '') DESC, id DESC LIMIT 12",
        own
      ),
      driver.all(
        `SELECT punch_date, action, event_time, work_location, latitude, longitude, is_proxy, proxy_by_name FROM punch_logs
         WHERE employee_id = $1 AND punch_date >= $2 ORDER BY punch_date ASC, id ASC`,
        [user.employeeId, getTodayDateKey(-ATTENDANCE_HISTORY_DAYS)]
      ),
      // Today's punches: HR sees the company, a manager only the team, an employee none but their own above.
      isAdmin || isManager
        ? driver.all(
            `SELECT l.*, e.name AS employee_name FROM punch_logs l JOIN employees e ON e.id = l.employee_id
             WHERE e.company_id = $1 AND l.punch_date = $2 ${isManager ? 'AND e.reporting_manager_id = $3' : ''}
             ORDER BY l.id DESC LIMIT 200`,
            isManager ? [activeCompanyId, getTodayDateKey(), user.employeeId] : [activeCompanyId, getTodayDateKey()]
          )
        : [],
      visible('attendance_regularizations'),
      driver.all('SELECT * FROM leave_balances WHERE company_id = $1 ORDER BY id ASC', [activeCompanyId]),
      driver.all('SELECT * FROM leave_rules WHERE company_id = $1 ORDER BY created_at DESC, id ASC', [activeCompanyId]),
      driver.all('SELECT * FROM holidays WHERE company_id = $1 ORDER BY id ASC', [activeCompanyId]),
      // A withdrawn leave request is shown only to the person who made it.
      driver.all(
        `SELECT * FROM leave_requests WHERE ${where} AND (status <> 'Withdrawn' OR employee_id = $2)
         ORDER BY created_at DESC, id DESC`,
        [activeCompanyId, user.employeeId]
      ),
      // Grievances are confidential: a manager never sees the team's.
      visible('hr_requests', isManager ? "AND (employee_id = $2 OR LOWER(category) NOT LIKE '%grievance%')" : ''),
      visible('reimbursements'),
      isAdmin
        ? driver.all('SELECT * FROM onboarding_records WHERE company_id = $1 ORDER BY created_at DESC, id DESC', [
            activeCompanyId,
          ])
        : isManager
        ? driver.all(
            'SELECT * FROM onboarding_records WHERE company_id = $1 AND department = $2 ORDER BY created_at DESC, id DESC',
            [activeCompanyId, user.department]
          )
        : [],
      visible('offboarding_requests'),
      driver.all('SELECT * FROM announcements WHERE company_id = $1 ORDER BY created_at DESC, id DESC', [
        activeCompanyId,
      ]),
      driver.all('SELECT * FROM policies WHERE company_id = $1 ORDER BY created_at DESC, id ASC', [activeCompanyId]),
      driver.all('SELECT * FROM notifications WHERE company_id = $1 ORDER BY created_at DESC, id ASC', [
        activeCompanyId,
      ]),
      driver.all('SELECT key, value FROM app_settings WHERE company_id = $1', [activeCompanyId]),
      activeCompanyId === 'cmp-trusent'
        ? driver.all("SELECT key, value FROM app_settings WHERE key IN ('attendanceConfig', 'leaveApprovalStages')")
        : [],
      isAdmin ? getDbStatus() : { connected: true },
    ]);

    const settings = { attendanceConfig: { ...DEFAULT_ATTENDANCE_CONFIG } };
    for (const row of legacySettingRows) {
      settings[row.key] = parseJsonSafe(row.value, {});
    }
    const prefix = `${activeCompanyId}:`;
    for (const row of settingRows) {
      const cleanKey = row.key.startsWith(prefix) ? row.key.slice(prefix.length) : row.key;
      if (cleanKey === 'attendanceConfig' || cleanKey === 'leaveApprovalStages') {
        settings[cleanKey] = parseJsonSafe(row.value, {});
      }
    }

    return {
      user,
      activeCompanyId,
      activeCompany,
      companies: companyList,
      users: userRows.map(mapUserRow),
      employees: employeeRows.map((row) => {
        const { salaryMonthly, checkIn, ...person } = mapEmployeeRow(row);
        return isAdmin ? { ...person, salaryMonthly, checkIn } : person;
      }),
      profile: parseJsonSafe(profileRow?.profile_data, {}),
      verifiedContact: mapVerifiedContact(contactRow),
      punchState: mapPunchStateRow(punchRow),
      punchLogs: punchLogRows.map(mapPunchLogRow),
      attendanceDays: mapAttendanceDays(attendanceRows),
      teamPunches: teamPunchRows.map((row) => ({ ...mapPunchLogRow(row), employeeName: row.employee_name })),
      regularizations: regRows.map(mapRegularizationRow),
      leaveBalances: balanceRows.map(mapLeaveBalanceRow),
      leaveRules: leaveRuleRows.map(mapLeaveRuleRow),
      holidays: holidayRows.map(mapHolidayRow),
      leaveRequests: leaveReqRows.map(mapLeaveRequestRow),
      hrRequests: hrReqRows.map(mapHrRequestRow),
      reimbursements: reimbRows.map(mapReimbursementRow),
      onboardingRecords: onbRows.map(mapOnboardingRow),
      offboardingRequests: offRows.map(mapOffboardingRow),
      announcements: annRows.map(mapAnnouncementRow),
      policies: policyRows.map((row) => policyFor(user, mapPolicyRow(row))),
      notifications: notifRows.map(mapNotificationRow),
      settings,
      dbStatus,
      demoMode: DEMO_MODE,
    };
  }

  return {
    prepareData,
    resetAndReseed,
    getDbStatus,
    getBootstrap,
  };
}
