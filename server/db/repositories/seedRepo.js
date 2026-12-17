import { hashPassword } from '../../utils/auth.js';
import {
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
  mapPunchStateRow,
  mapRegularizationRow,
  mapReimbursementRow,
  mapUserRow,
  parseJsonSafe,
} from '../mappers.js';
import {
  SEED_ANNOUNCEMENTS,
  SEED_EMPLOYEES,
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

export const DEFAULT_SECURITY_CONFIG = {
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

function buildProfileForUser(user) {
  const matchingEmp = SEED_EMPLOYEES.find((e) => e.id === user.employeeId) || SEED_EMPLOYEES[0];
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
      dateOfJoining: '13-06-2025',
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

export async function seedWithRunner(runner) {
  for (const user of SEED_USERS) {
    await runner.run(
      `INSERT INTO users (id, employee_id, email, name, role, designation, department, password_hash, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [user.id, user.employeeId, user.email.toLowerCase(), user.name, user.role, user.designation, user.department, hashPassword(user.password), true]
    );
  }

  for (const emp of SEED_EMPLOYEES) {
    await runner.run(
      `INSERT INTO employees (id, name, designation, department, location, city, employment_type, reporting_manager_id, email, status, check_in, salary_monthly)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        emp.id,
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
      ]
    );
  }

  for (const user of SEED_USERS) {
    if (user.employeeId === 'EMP1002') continue;
    await runner.run(
      `INSERT INTO employee_profiles (persona_key, employee_id, profile_data)
       VALUES ($1, $2, $3)`,
      [user.role, user.employeeId, JSON.stringify(buildProfileForUser(user))]
    );
  }

  await runner.run(
    `INSERT INTO punch_state (employee_id, is_checked_in, check_in_time, check_out_time, total_hours, last_punch_out)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      SEED_PUNCH_STATE.employeeId,
      SEED_PUNCH_STATE.isCheckedIn,
      SEED_PUNCH_STATE.checkInTime,
      SEED_PUNCH_STATE.checkOutTime,
      SEED_PUNCH_STATE.totalHours,
      SEED_PUNCH_STATE.lastPunchOut,
    ]
  );

  await runner.run(
    `INSERT INTO punch_logs (employee_id, action, event_time, work_location)
     VALUES ($1, $2, $3, $4)`,
    ['EMP1001', 'Check-In', SEED_PUNCH_STATE.checkInTime, 'Gurugram Office']
  );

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

  for (const rule of SEED_LEAVE_RULES) {
    await runner.run(
      `INSERT INTO leave_rules (
         id, code, leave_type, accrual_frequency, annual_quota, accrual_basis,
         sick_leave_rule, max_accumulation, auto_lapse, carry_forward_limit,
         encashment_limit, labour_category, employment_type, hierarchy_tier, govt_clause, state_name
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        rule.id,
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

  for (const holiday of SEED_HOLIDAYS) {
    await runner.run(
      `INSERT INTO holidays (id, name, holiday_date, month_label, city, holiday_type, govt_clause, icon_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [holiday.id, holiday.name, holiday.date, holiday.month, holiday.city, holiday.type, holiday.govtClause, holiday.icon]
    );
  }

  for (const leaveReq of SEED_LEAVE_REQUESTS) {
    await runner.run(
      `INSERT INTO leave_requests (id, employee, type, from_date, to_date, days, reason, approver_chain, is_proxy, status, applied_on)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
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
      ]
    );
  }

  for (const reqItem of SEED_HR_REQUESTS) {
    await runner.run(
      `INSERT INTO hr_requests (id, category, subject, details, priority, status, created_at_label)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [reqItem.id, reqItem.category, reqItem.subject, reqItem.details || '', reqItem.priority, reqItem.status, reqItem.createdAt]
    );
  }

  for (const reimb of SEED_REIMBURSEMENTS) {
    await runner.run(
      `INSERT INTO reimbursements (id, title, category, purpose, travel_city, travel_dates, amount, expense_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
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

  await runner.run(
    `INSERT INTO app_settings (key, value) VALUES ($1, $2)`,
    ['attendanceConfig', JSON.stringify(DEFAULT_ATTENDANCE_CONFIG)]
  );
  await runner.run(
    `INSERT INTO app_settings (key, value) VALUES ($1, $2)`,
    ['securityConfig', JSON.stringify(DEFAULT_SECURITY_CONFIG)]
  );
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

  async function seedIfEmpty() {
    const row = await driver.get('SELECT COUNT(*) AS count FROM users');
    if (Number(row?.count || 0) === 0) {
      await driver.tx(async (runner) => {
        await seedWithRunner(runner);
      });
    }
  }

  async function resetAndReseed() {
    await driver.tx(async (runner) => {
      const tables = [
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
        'employees',
        'users',
      ];
      for (const tbl of tables) {
        await runner.run(`DELETE FROM ${tbl}`);
      }
      await seedWithRunner(runner);
    });
  }

  async function getBootstrap(currentUser = null) {
    const [
      userRows,
      employeeRows,
      profileRows,
      punchRow,
      punchLogRows,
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
      dbStatus,
    ] = await Promise.all([
      driver.all('SELECT * FROM users ORDER BY id ASC'),
      driver.all('SELECT * FROM employees ORDER BY id ASC'),
      driver.all('SELECT * FROM employee_profiles ORDER BY persona_key ASC'),
      driver.get('SELECT * FROM punch_state WHERE employee_id = $1', ['EMP1001']),
      driver.all('SELECT * FROM punch_logs ORDER BY id DESC LIMIT 12'),
      driver.all('SELECT * FROM attendance_regularizations ORDER BY created_at DESC, id DESC'),
      driver.all('SELECT * FROM leave_balances ORDER BY id ASC'),
      driver.all('SELECT * FROM leave_rules ORDER BY created_at DESC, id ASC'),
      driver.all('SELECT * FROM holidays ORDER BY id ASC'),
      driver.all('SELECT * FROM leave_requests ORDER BY created_at DESC, id DESC'),
      driver.all('SELECT * FROM hr_requests ORDER BY created_at DESC, id DESC'),
      driver.all('SELECT * FROM reimbursements ORDER BY created_at DESC, id DESC'),
      driver.all('SELECT * FROM onboarding_records ORDER BY created_at DESC, id DESC'),
      driver.all('SELECT * FROM offboarding_requests ORDER BY created_at DESC, id DESC'),
      driver.all('SELECT * FROM announcements ORDER BY created_at DESC, id DESC'),
      driver.all('SELECT * FROM policies ORDER BY created_at DESC, id ASC'),
      driver.all('SELECT * FROM notifications ORDER BY created_at DESC, id ASC'),
      driver.all('SELECT * FROM app_settings'),
      getDbStatus(),
    ]);

    const profiles = {};
    for (const row of profileRows) {
      profiles[row.persona_key] = parseJsonSafe(row.profile_data, {});
    }

    const settings = {
      attendanceConfig: { ...DEFAULT_ATTENDANCE_CONFIG },
      securityConfig: { ...DEFAULT_SECURITY_CONFIG },
    };
    for (const row of settingRows) {
      settings[row.key] = parseJsonSafe(row.value, {});
    }

    return {
      user: currentUser,
      users: userRows.map(mapUserRow),
      employees: employeeRows.map(mapEmployeeRow),
      profiles,
      punchState: mapPunchStateRow(punchRow) || SEED_PUNCH_STATE,
      punchLogs: punchLogRows.map((l) => ({
        id: l.id,
        employeeId: l.employee_id,
        action: l.action,
        time: l.event_time,
        location: l.work_location || 'Gurugram Office',
      })),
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
      policies: policyRows.map(mapPolicyRow),
      notifications: notifRows.map(mapNotificationRow),
      settings,
      dbStatus,
    };
  }

  return {
    seedIfEmpty,
    resetAndReseed,
    getDbStatus,
    getBootstrap,
  };
}
