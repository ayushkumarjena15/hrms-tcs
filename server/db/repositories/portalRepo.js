import { mapVerifiedContact } from './contactRepo.js';
import { addTodayStatus } from './todayStatus.js';
import { exitApprovalSteps, exitStatus } from './requestsRepo.js';
import { OFFICIAL_HOLIDAYS } from '../officialHolidays.js';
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
import { visibleHrRequests, visibleTo } from './accessRepo.js';
import { DEFAULT_LEAVE_BALANCES, DEFAULT_LEAVE_RULES, MAIN_COMPANY } from '../companyDefaults.js';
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
export async function addCompanyDefaults(runner, companyId = 'cmp-trusent') {
  for (const rule of DEFAULT_LEAVE_RULES) {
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

export function createPortalRepository(driver) {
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
      await driver.tx(async (runner) => {
        await insertCompanyRecord(runner, MAIN_COMPANY);
        await addCompanyDefaults(runner, MAIN_COMPANY.id);
        for (const bal of DEFAULT_LEAVE_BALANCES) {
          await runner.run(
            'INSERT INTO leave_balances (id, company_id, type, code, used, total, color) VALUES ($1, $2, $3, $4, 0, $5, $6)',
            [bal.id, MAIN_COMPANY.id, bal.type, bal.code, bal.total, bal.color]
          );
        }
      });
    }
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
        for (const bal of DEFAULT_LEAVE_BALANCES) {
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
        for (const rule of DEFAULT_LEAVE_RULES) {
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

      await insertCompanyRecord(runner, MAIN_COMPANY);
    });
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
    const hrRequestScope = visibleHrRequests(user, activeCompanyId);
    const visible = (table) =>
      driver.all(`SELECT * FROM ${table} WHERE ${where} ORDER BY created_at DESC, id DESC`, params);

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
      driver.all(
        `SELECT * FROM hr_requests WHERE ${hrRequestScope.where} ORDER BY created_at DESC, id DESC`,
        hrRequestScope.params
      ),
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
    ]);

    const people = await addTodayStatus(driver, activeCompanyId, employeeRows.map(mapEmployeeRow));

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
      employees: people.map(({ salaryMonthly, checkIn, ...person }) => {
        if (isAdmin) return { ...person, salaryMonthly, checkIn };
        return isManager && person.reportingManagerId === user.employeeId ? { ...person, checkIn } : person;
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
    };
  }

  return {
    prepareData,
    getDbStatus,
    getBootstrap,
  };
}
