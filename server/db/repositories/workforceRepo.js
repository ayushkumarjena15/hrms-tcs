import {
  computeNextPrefixedId,
  getTodayDateKey,
  mapAttendanceDays,
  mapEmployeeRow,
  mapOnboardingRow,
  mapPunchLogRow,
  mapPunchStateRow,
  mapRegularizationRow,
  mapUserRow,
  parseJsonSafe,
} from '../mappers.js';
import { createTemporaryPassword, hashPassword } from '../../utils/auth.js';
import { placeName, UNKNOWN_PLACE } from '../../utils/placeName.js';
import { httpError } from '../../utils/httpError.js';
import { cleanEmail, insertUser } from './authRepo.js';
import { DEFAULT_ATTENDANCE_CONFIG } from './portalRepo.js';
import { addTodayStatus } from './todayStatus.js';
import { alreadyDecided, refreshExitSteps, saveDecision } from './requestsRepo.js';

function parseTimeMinutes(str) {
  const m = String(str || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const mer = m[3].toUpperCase();
  if (mer === 'AM' && hh === 12) hh = 0;
  if (mer === 'PM' && hh !== 12) hh += 12;
  return hh * 60 + mm;
}

function formatTo12Hour(raw, fallbackTime) {
  const text = String(raw || '').trim();
  if (!text) return fallbackTime;
  const ampm = text.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampm) {
    const hh = Number(ampm[1]);
    const mm = Number(ampm[2]);
    if (hh < 1 || hh > 12 || mm < 0 || mm > 59) return null;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${ampm[3].toUpperCase()}`;
  }
  const h24 = text.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (h24) {
    const hh24 = Number(h24[1]);
    const mm = Number(h24[2]);
    if (hh24 < 0 || hh24 > 23 || mm < 0 || mm > 59) return null;
    const mer = hh24 >= 12 ? 'PM' : 'AM';
    const hh12 = hh24 % 12 || 12;
    return `${String(hh12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${mer}`;
  }
  return null;
}

function computeElapsedHours(checkInTime, checkOutTime) {
  const start = parseTimeMinutes(checkInTime);
  const end = parseTimeMinutes(checkOutTime);
  if (start === null || end === null) return '00h 00m';
  const diff = Math.max(0, end - start);
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}

/** What a regularization corrects, and the times it needs. */
const SESSIONS = {
  'Wrong Punch Correction': { needsIn: false, needsOut: false },
  'Missed Check-In Correction': { needsIn: true, needsOut: false },
  'Missed Check-Out Correction': { needsIn: false, needsOut: true },
  'Full Day (10:00 AM - 06:00 PM)': { needsIn: true, needsOut: true },
  'Client Site / On Duty': { needsIn: true, needsOut: true },
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** The days of a request, sorted. An interval holds its first and last day. */
function regularizationDays(mode, dates, max = 31) {
  const list = Array.isArray(dates) ? [...new Set(dates)].sort() : [];
  if (!list.length || list.length > max || !list.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)))) {
    throw httpError(400, `Please choose the date to correct (at most ${max} days).`);
  }
  if (mode !== 'interval') return list;
  const days = [];
  for (let time = Date.parse(list[0]); time <= Date.parse(list.at(-1)); time += DAY_MS) {
    if (days.length === max) throw httpError(400, `At most ${max} days can be corrected at once.`);
    days.push(new Date(time).toISOString().slice(0, 10));
  }
  return days;
}

/** Monday to Friday days after the first date, up to and including the second. */
function workdaysBetween(from, to) {
  let count = 0;
  for (let time = Date.parse(from) + DAY_MS; time <= Date.parse(to); time += DAY_MS) {
    if (![0, 6].includes(new Date(time).getUTCDay())) count += 1;
  }
  return count;
}

export function createWorkforceRepository(driver) {
  const withTodayStatus = async (row) =>
    (await addTodayStatus(driver, row.company_id || 'cmp-trusent', [mapEmployeeRow(row)]))[0];

  /** A reporting manager must be able to sign in and approve, and must not be in the employee's own team. */
  async function assertCanManage(managerId, employeeId, companyId) {
    if (managerId === employeeId) throw httpError(400, 'An employee cannot report to themselves.');
    const manager = await driver.get(
      `SELECT e.id, e.name, u.role, u.is_active FROM employees e LEFT JOIN users u ON u.employee_id = e.id
       WHERE e.id = $1 AND e.company_id = $2`,
      [managerId, companyId]
    );
    if (!manager) throw httpError(400, 'Reporting manager not found in this company.');
    if (!['manager', 'hr_admin'].includes(manager.role) || !manager.is_active) {
      throw httpError(400, `${manager.name} cannot approve requests. Give them the Manager role and an active login first.`);
    }
    const seen = new Set();
    for (let id = managerId; id && !seen.has(id); ) {
      seen.add(id);
      const person = await driver.get('SELECT reporting_manager_id FROM employees WHERE id = $1', [id]);
      id = person?.reporting_manager_id;
      if (employeeId && id === employeeId) {
        throw httpError(400, `${manager.name} is in this employee's own team. Change the manager of ${manager.name} first.`);
      }
    }
  }

  async function addEmployee(actor, {
    companyId = 'cmp-trusent',
    name,
    designation,
    department,
    location,
    city,
    employmentType,
    reportingManagerId,
    email,
    salaryMonthly,
    joiningDate,
    role = 'employee',
  }) {
    if (!['employee', 'manager', 'hr_admin'].includes(role)) throw httpError(400, 'Role is not valid.');
    if (role === 'hr_admin' && actor.role !== 'super_admin') {
      throw httpError(403, 'Only a Super Admin can add an HR Admin.');
    }
    const workEmail = cleanEmail(email);
    if (await driver.get('SELECT id FROM users WHERE LOWER(email) = $1', [workEmail])) {
      throw httpError(409, 'An account with this work email already exists.');
    }
    if (reportingManagerId) await assertCanManage(reportingManagerId, null, companyId);
    const temporaryPassword = createTemporaryPassword();
    const passwordHash = await hashPassword(temporaryPassword);
    const existing = await driver.all('SELECT id FROM employees');
    const id = computeNextPrefixedId(existing, 'EMP', 1007);
    const derivedCity = city || (String(location || '').includes('Bengaluru') ? 'Bengaluru' : String(location || '').includes('Mumbai') ? 'Mumbai' : 'Gurugram');
    const nextJoiningDate = String(joiningDate || '').trim() || new Date().toISOString().slice(0, 10);

    await driver.tx(async (runner) => {
      await runner.run(
        `INSERT INTO employees (
           id, company_id, name, designation, department, location, city, employment_type, reporting_manager_id, email, status, check_in, salary_monthly, joining_date
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
          id,
          companyId,
          name,
          designation,
          department,
          location || `${derivedCity} Office`,
          derivedCity,
          employmentType || 'Full-Time Employee',
          reportingManagerId || null,
          workEmail,
          'Not In Yet',
          '',
          Number(salaryMonthly || 0),
          nextJoiningDate,
        ]
      );
      await insertUser(runner, {
        companyId,
        employeeId: id,
        email: workEmail,
        name,
        role,
        designation,
        department,
        passwordHash,
        temporary: true,
      });
    });

    const row = await driver.get('SELECT * FROM employees WHERE id = $1', [id]);
    return { employee: await withTodayStatus(row), temporaryPassword };
  }

  async function updateEmployee(actor, employeeId, patch = {}, activeCompanyId) {
    const existingRow = await driver.get('SELECT * FROM employees WHERE id = $1', [employeeId]);
    if (!existingRow) throw httpError(404, 'Employee not found.');
    const empCompanyId = existingRow.company_id || 'cmp-trusent';

    if (actor.role !== 'super_admin' && empCompanyId !== (actor.companyId || 'cmp-trusent')) {
      throw httpError(403, 'You can only edit employees within your own company.');
    }
    if (activeCompanyId && empCompanyId !== activeCompanyId) {
      throw httpError(403, 'Switch companies to edit an employee in another company.');
    }

    const cur = mapEmployeeRow(existingRow);
    const nextEmail = patch.email !== undefined ? cleanEmail(patch.email) : cur.email;
    const dupUser = await driver.get(
      'SELECT id FROM users WHERE LOWER(email) = $1 AND employee_id != $2',
      [nextEmail, employeeId]
    );
    if (dupUser) {
      throw httpError(409, 'Another account already uses that work email.');
    }

    const nextMgr =
      patch.reportingManagerId !== undefined ? patch.reportingManagerId || null : cur.reportingManagerId;
    const managerChanged = nextMgr !== cur.reportingManagerId;
    if (managerChanged && nextMgr) await assertCanManage(nextMgr, employeeId, empCompanyId);

    const nextCity =
      patch.city !== undefined ? String(patch.city || '').trim() || cur.city : cur.city;
    const nextLocation =
      patch.location !== undefined
        ? String(patch.location || '').trim() || `${nextCity} Office`
        : cur.location;
    const nextName = String(patch.name ?? cur.name).trim() || cur.name;
    const nextDesignation = String(patch.designation ?? cur.designation).trim() || cur.designation;
    const nextDepartment = String(patch.department ?? cur.department).trim() || cur.department;
    const nextEmpType = String(patch.employmentType ?? cur.employmentType).trim() || cur.employmentType;
    const nextSalary =
      patch.salaryMonthly !== undefined ? Number(patch.salaryMonthly || 0) : cur.salaryMonthly;
    const nextJoiningDate =
      patch.joiningDate !== undefined
        ? String(patch.joiningDate || '').trim() || cur.joiningDate || null
        : cur.joiningDate;

    await driver.tx(async (runner) => {
      await runner.run(
        `UPDATE employees SET
           name = $1, designation = $2, department = $3, location = $4, city = $5,
           employment_type = $6, reporting_manager_id = $7, email = $8, salary_monthly = $9,
           joining_date = $10
         WHERE id = $11`,
        [
          nextName,
          nextDesignation,
          nextDepartment,
          nextLocation,
          nextCity,
          nextEmpType,
          nextMgr,
          nextEmail,
          nextSalary,
          nextJoiningDate,
          employeeId,
        ]
      );
      await runner.run(
        `UPDATE users SET email = $1, name = $2, designation = $3, department = $4
         WHERE employee_id = $5 AND role != 'super_admin'`,
        [nextEmail, nextName, nextDesignation, nextDepartment, employeeId]
      );
      if (managerChanged) await refreshExitSteps(runner, employeeId);
    });

    const updated = await driver.get('SELECT * FROM employees WHERE id = $1', [employeeId]);
    const userRow = await driver.get('SELECT * FROM users WHERE employee_id = $1', [employeeId]);
    return {
      employee: await withTodayStatus(updated),
      user: mapUserRow(userRow),
    };
  }

  async function deleteEmployee(actor, employeeId, activeCompanyId) {
    if (actor.employeeId === employeeId) {
      throw httpError(403, 'You cannot remove your own account.');
    }
    const existingRow = await driver.get('SELECT * FROM employees WHERE id = $1', [employeeId]);
    if (!existingRow) throw httpError(404, 'Employee not found.');
    const empCompanyId = existingRow.company_id || 'cmp-trusent';

    if (actor.role !== 'super_admin' && empCompanyId !== (actor.companyId || 'cmp-trusent')) {
      throw httpError(403, 'You can only remove employees belonging to your own company.');
    }
    if (activeCompanyId && empCompanyId !== activeCompanyId) {
      throw httpError(403, 'Switch companies to remove an employee in another company.');
    }

    const userRow = await driver.get('SELECT id, role FROM users WHERE employee_id = $1', [employeeId]);
    if (userRow && (userRow.role === 'super_admin' || userRow.role === 'hr_admin') && actor.role !== 'super_admin') {
      throw httpError(403, 'Only a Super Admin can remove an administrator account.');
    }

    await driver.tx(async (runner) => {
      const team = await runner.all('SELECT id FROM employees WHERE reporting_manager_id = $1', [employeeId]);
      await runner.run('UPDATE employees SET reporting_manager_id = NULL WHERE reporting_manager_id = $1', [employeeId]);
      for (const member of team) await refreshExitSteps(runner, member.id);
      await runner.run("DELETE FROM users WHERE employee_id = $1 AND role != 'super_admin'", [employeeId]);
      await runner.run('DELETE FROM punch_state WHERE employee_id = $1', [employeeId]);
      await runner.run('DELETE FROM punch_logs WHERE employee_id = $1', [employeeId]);
      await runner.run('DELETE FROM employee_profiles WHERE employee_id = $1 OR persona_key = $1', [employeeId]);
      await runner.run('DELETE FROM contact_verifications WHERE employee_id = $1', [employeeId]);
      await runner.run('DELETE FROM payroll_records WHERE employee_id = $1', [employeeId]);
      await runner.run('DELETE FROM payroll_proofs WHERE employee_id = $1', [employeeId]);
      await runner.run('DELETE FROM employees WHERE id = $1', [employeeId]);
    });

    return { deletedId: employeeId };
  }

  /** One profile per employee. */
  async function saveProfile(employeeId, profileData) {
    await driver.run(
      `INSERT INTO employee_profiles (persona_key, employee_id, profile_data, updated_at)
       VALUES ($1, $1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (persona_key) DO UPDATE SET profile_data = EXCLUDED.profile_data, updated_at = CURRENT_TIMESTAMP`,
      [employeeId, JSON.stringify(profileData || {})]
    );
    return profileData || {};
  }

  async function executeSinglePunch(
    runner,
    { employeeId, action, punchDate, today, eventTime, location, place = {}, proxy = null }
  ) {
    const isToday = punchDate === today;
    const current = isToday ? await runner.get('SELECT * FROM punch_state WHERE employee_id = $1', [employeeId]) : null;
    const dateLogs = await runner.all(
      'SELECT action, event_time FROM punch_logs WHERE employee_id = $1 AND punch_date = $2 ORDER BY id ASC',
      [employeeId, punchDate]
    );

    const sameDayState = isToday && current && current.punch_date === today;
    const checkInLog = dateLogs.find((l) => l.action === 'Check-In');
    const hasCheckOutLog = dateLogs.some((l) => l.action === 'Check-Out');
    const hasPunchedInOnDate = Boolean(checkInLog) || (sameDayState && Boolean(current.check_in_time));
    const hasPunchedOutOnDate = hasCheckOutLog || (sameDayState && Boolean(current.check_out_time));

    const reqAction =
      action === 'Check-In' || action === 'in'
        ? 'Check-In'
        : action === 'Check-Out' || action === 'out'
        ? 'Check-Out'
        : !hasPunchedInOnDate
        ? 'Check-In'
        : !hasPunchedOutOnDate
        ? 'Check-Out'
        : 'LIMIT_REACHED';

    if ((hasPunchedInOnDate && hasPunchedOutOnDate) || reqAction === 'LIMIT_REACHED') {
      throw httpError(400, `Daily punch limit reached for ${punchDate}: only one Punch In and one Punch Out are allowed per day.`);
    }
    if (reqAction === 'Check-In' && hasPunchedInOnDate) {
      throw httpError(400, `Already punched in on ${punchDate}. Only one Punch In per day is allowed.`);
    }
    if (reqAction === 'Check-Out' && !hasPunchedInOnDate) {
      throw httpError(400, `Cannot record Check-Out on ${punchDate} before Check-In.`);
    }
    if (reqAction === 'Check-Out' && hasPunchedOutOnDate) {
      throw httpError(400, `Already punched out on ${punchDate}. Only one Punch Out per day is allowed.`);
    }

    const isProxy = Boolean(proxy);
    const proxyById = proxy?.byId || null;
    const proxyByName = proxy?.byName || null;
    const proxyNote = proxy?.note || '';

    if (reqAction === 'Check-In') {
      if (isToday) {
        const prevLastOut =
          current?.last_punch_out ||
          (current?.check_out_time ? `${current.check_out_time} (${current.punch_date || 'Previous'})` : null);
        await runner.run(
          `INSERT INTO punch_state (employee_id, is_checked_in, check_in_time, check_out_time, total_hours, last_punch_out, punch_date, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
           ON CONFLICT (employee_id) DO UPDATE SET
             is_checked_in = EXCLUDED.is_checked_in,
             check_in_time = EXCLUDED.check_in_time,
             check_out_time = EXCLUDED.check_out_time,
             total_hours = EXCLUDED.total_hours,
             last_punch_out = EXCLUDED.last_punch_out,
             punch_date = EXCLUDED.punch_date,
             updated_at = CURRENT_TIMESTAMP`,
          [employeeId, true, eventTime, null, '00h 00m', prevLastOut, today]
        );
        const mins = parseTimeMinutes(eventTime);
        const nextStatus = mins !== null && mins >= 10 * 60 + 15 ? 'Late' : 'Present';
        await runner.run('UPDATE employees SET status = $1, check_in = $2 WHERE id = $3', [
          nextStatus,
          eventTime,
          employeeId,
        ]);
      }
      await runner.run(
        `INSERT INTO punch_logs (employee_id, action, event_time, work_location, punch_date, latitude, longitude, accuracy_m, is_proxy, proxy_by_id, proxy_by_name, proxy_note)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          employeeId,
          'Check-In',
          eventTime,
          location,
          punchDate,
          place.latitude ?? null,
          place.longitude ?? null,
          place.accuracy ?? null,
          isProxy,
          proxyById,
          proxyByName,
          proxyNote,
        ]
      );
    } else {
      const checkInTime = checkInLog?.event_time || (sameDayState ? current?.check_in_time : null);
      const totalHours = computeElapsedHours(checkInTime, eventTime);
      if (isToday) {
        await runner.run(
          `INSERT INTO punch_state (employee_id, is_checked_in, check_in_time, check_out_time, total_hours, last_punch_out, punch_date, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
           ON CONFLICT (employee_id) DO UPDATE SET
             is_checked_in = EXCLUDED.is_checked_in,
             check_out_time = EXCLUDED.check_out_time,
             last_punch_out = EXCLUDED.last_punch_out,
             total_hours = EXCLUDED.total_hours,
             punch_date = EXCLUDED.punch_date,
             updated_at = CURRENT_TIMESTAMP`,
          [employeeId, false, checkInTime, eventTime, totalHours, `${eventTime} (Today)`, today]
        );
      }
      await runner.run(
        `INSERT INTO punch_logs (employee_id, action, event_time, work_location, punch_date, latitude, longitude, accuracy_m, is_proxy, proxy_by_id, proxy_by_name, proxy_note)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          employeeId,
          'Check-Out',
          eventTime,
          location,
          punchDate,
          place.latitude ?? null,
          place.longitude ?? null,
          place.accuracy ?? null,
          isProxy,
          proxyById,
          proxyByName,
          proxyNote,
        ]
      );
    }
  }

  async function punchAttendance({ employeeId, place, action }) {
    const today = getTodayDateKey();
    const location = placeName(place.latitude, place.longitude) || UNKNOWN_PLACE;
    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    return driver.tx(async (runner) => {
      await executeSinglePunch(runner, {
        employeeId,
        action,
        punchDate: today,
        today,
        eventTime: nowTime,
        location,
        place,
      });

      const updated = await runner.get('SELECT * FROM punch_state WHERE employee_id = $1', [employeeId]);
      const logs = await runner.all(
        "SELECT * FROM punch_logs WHERE employee_id = $1 ORDER BY COALESCE(punch_date, '') DESC, id DESC LIMIT 12",
        [employeeId]
      );
      return {
        punchState: mapPunchStateRow(updated, today),
        punchLogs: logs.map(mapPunchLogRow),
      };
    });
  }

  async function proxyPunchAttendance({
    employee,
    actor,
    companyId = 'cmp-trusent',
    action = 'Full-Day',
    punchDate,
    time,
    inTime,
    outTime,
    reason,
    place = {},
  }) {
    const today = getTodayDateKey();
    const targetDate = String(punchDate || today).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      throw httpError(400, 'Please enter a valid attendance date (YYYY-MM-DD).');
    }
    if (targetDate > today) {
      throw httpError(400, 'Proxy attendance cannot be logged for a future date.');
    }

    const cleanAction = String(action || '').trim();
    const reqMode =
      cleanAction === 'Full-Day' || cleanAction === 'full'
        ? 'Full-Day'
        : cleanAction === 'Check-In' || cleanAction === 'in'
        ? 'Check-In'
        : cleanAction === 'Check-Out' || cleanAction === 'out'
        ? 'Check-Out'
        : null;
    if (!reqMode) {
      throw httpError(400, 'Select Check-In, Check-Out, or Full-Day for proxy attendance.');
    }

    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const location =
      placeName(place?.latitude, place?.longitude) ||
      `Proxy · ${employee.location || employee.city || 'Office'}`;
    const proxy = {
      byId: actor.employeeId,
      byName: actor.name,
      note: String(reason || '').trim() || `Proxy attendance logged by ${actor.name}`,
    };

    const result = await driver.tx(async (runner) => {
      if (reqMode === 'Full-Day') {
        const formattedIn = formatTo12Hour(inTime, '09:30 AM');
        const formattedOut = formatTo12Hour(outTime, '06:30 PM');
        if (!formattedIn || !formattedOut) {
          throw httpError(400, 'Please enter valid Check-In and Check-Out times.');
        }
        const inMins = parseTimeMinutes(formattedIn);
        const outMins = parseTimeMinutes(formattedOut);
        if (inMins !== null && outMins !== null && outMins <= inMins) {
          throw httpError(400, 'Check-Out time must be after Check-In time.');
        }
        await executeSinglePunch(runner, {
          employeeId: employee.id,
          action: 'Check-In',
          punchDate: targetDate,
          today,
          eventTime: formattedIn,
          location,
          place,
          proxy,
        });
        await executeSinglePunch(runner, {
          employeeId: employee.id,
          action: 'Check-Out',
          punchDate: targetDate,
          today,
          eventTime: formattedOut,
          location,
          place,
          proxy,
        });
      } else {
        const fallback = reqMode === 'Check-In' ? inTime : outTime;
        const formattedTime = formatTo12Hour(time || fallback, nowTime);
        if (!formattedTime) {
          throw httpError(400, 'Please enter a valid punch time.');
        }
        await executeSinglePunch(runner, {
          employeeId: employee.id,
          action: reqMode,
          punchDate: targetDate,
          today,
          eventTime: formattedTime,
          location,
          place,
          proxy,
        });
      }

      const empRow = await runner.get('SELECT * FROM employees WHERE id = $1', [employee.id]);
      const empPunchRow = await runner.get('SELECT * FROM punch_state WHERE employee_id = $1', [employee.id]);
      const createdLogs = await runner.all(
        `SELECT l.*, e.name AS employee_name
         FROM punch_logs l JOIN employees e ON e.id = l.employee_id
         WHERE l.employee_id = $1 AND l.punch_date = $2
         ORDER BY l.id DESC`,
        [employee.id, targetDate]
      );
      const isManager = actor.role === 'manager';
      const teamPunchRows = await runner.all(
        `SELECT l.*, e.name AS employee_name FROM punch_logs l JOIN employees e ON e.id = l.employee_id
         WHERE e.company_id = $1 AND l.punch_date = $2 ${isManager ? 'AND e.reporting_manager_id = $3' : ''}
         ORDER BY l.id DESC LIMIT 200`,
        isManager ? [companyId, today, actor.employeeId] : [companyId, today]
      );

      return {
        employee: empRow,
        punchState: mapPunchStateRow(empPunchRow, today),
        punchLogs: createdLogs.map((row) => ({ ...mapPunchLogRow(row), employeeName: row.employee_name })),
        teamPunches: teamPunchRows.map((row) => ({ ...mapPunchLogRow(row), employeeName: row.employee_name })),
      };
    });
    return { ...result, employee: await withTodayStatus(result.employee) };
  }

  /**
   * Request to correct the punches of one or more days. Nothing changes in the attendance until the
   * reporting manager or HR Admin approves it. The real punches always stay saved.
   */
  async function submitRegularization({ companyId, employeeId, mode, modeLabel, dates, summary, session, reason, inTime, outTime }) {
    const cfgRow = await driver.get('SELECT value FROM app_settings WHERE key = $1', [`${companyId}:attendanceConfig`]);
    const cfg = { ...DEFAULT_ATTENDANCE_CONFIG, ...parseJsonSafe(cfgRow?.value, {}) };
    if (cfg.regularizationEnabled === false) {
      throw httpError(400, 'Attendance regularization is currently disabled by company policy.');
    }

    const days = regularizationDays(mode, dates);
    const today = getTodayDateKey();
    if (days.at(-1) > today) throw httpError(400, 'A future date cannot be corrected.');
    const person = await driver.get('SELECT joining_date FROM employees WHERE id = $1', [employeeId]);
    const joinedOn = /^\d{4}-\d{2}-\d{2}/.exec(person?.joining_date || '')?.[0];
    if (joinedOn && days[0] < joinedOn) throw httpError(400, 'A date before your joining date cannot be corrected.');
    const limit = Math.max(1, Math.ceil(Number(cfg.maxWindowHours || 48) / 24));
    if (workdaysBetween(days[0], today) > limit) {
      throw httpError(400, `The time limit has passed: a punch can be corrected within ${limit} working days. Please ask HR Admin.`);
    }

    const { needsIn, needsOut } = SESSIONS[session] || {};
    if (needsIn === undefined) throw httpError(400, 'Please choose what has to be corrected.');
    const correctIn = formatTo12Hour(inTime, '');
    const correctOut = formatTo12Hour(outTime, '');
    if (correctIn === null || correctOut === null) throw httpError(400, 'Please enter a valid time.');
    if (needsIn && !correctIn) throw httpError(400, 'Please enter the correct punch-in time.');
    if (needsOut && !correctOut) throw httpError(400, 'Please enter the correct punch-out time.');
    if (!correctIn && !correctOut) throw httpError(400, 'Please enter the correct time.');

    const punches = new Map(
      mapAttendanceDays(
        await driver.all(
          'SELECT * FROM punch_logs WHERE employee_id = $1 AND punch_date >= $2 AND punch_date <= $3 ORDER BY punch_date ASC, id ASC',
          [employeeId, days[0], days.at(-1)]
        )
      ).map((day) => [day.date, day])
    );
    for (const day of days) {
      const start = parseTimeMinutes(correctIn || punches.get(day)?.inTime);
      const end = parseTimeMinutes(correctOut || punches.get(day)?.outTime);
      if (start === null) throw httpError(400, `There is no punch-in on ${day}. Please enter the punch-in time too.`);
      if (end !== null && end <= start) throw httpError(400, `On ${day} the punch-out time must be after the punch-in time.`);
    }

    const waiting = await driver.all("SELECT * FROM attendance_regularizations WHERE employee_id = $1 AND status = 'Pending'", [employeeId]);
    const clash = waiting.map(mapRegularizationRow).find((r) => regularizationDays(r.mode, r.dates, 400).some((d) => days.includes(d)));
    if (clash) throw httpError(409, `Request ${clash.id} for this date is still waiting. Delete it first to send a new one.`);

    const existing = await driver.all('SELECT id FROM attendance_regularizations');
    const id = computeNextPrefixedId(existing, 'REG-', 201);
    const punched = days.length === 1 ? punches.get(days[0]) : null;
    const automatic = cfg.requireManagerApproval === false;
    await driver.run(
      `INSERT INTO attendance_regularizations (
         id, company_id, employee_id, mode, mode_label, dates, summary, session, reason, status,
         in_time, out_time, punched_in, punched_out, decided_by, decided_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        id, companyId, employeeId, mode, modeLabel, JSON.stringify(dates), summary, session, reason,
        automatic ? 'Approved' : 'Pending',
        correctIn, correctOut, punched?.inTime || '', punched?.outTime || '',
        automatic ? 'company rule' : null, automatic ? new Date().toISOString() : null,
      ]
    );
    const row = await driver.get('SELECT * FROM attendance_regularizations WHERE id = $1', [id]);
    return mapRegularizationRow(row);
  }

  async function updateRegularizationStatus(id, status, person) {
    const saved = await saveDecision(driver, 'attendance_regularizations', id, status, person);
    const row = await driver.get('SELECT * FROM attendance_regularizations WHERE id = $1', [id]);
    if (!saved) throw alreadyDecided(row);
    return mapRegularizationRow(row);
  }

  async function deleteRegularization(id) {
    await driver.run('DELETE FROM attendance_regularizations WHERE id = $1', [id]);
    return { deletedId: id };
  }

  async function createOnboardingRecord(payload, companyId = 'cmp-trusent') {
    const existing = await driver.all('SELECT id FROM onboarding_records');
    const id = computeNextPrefixedId(existing, 'ONB-', 101);
    const companyRow = await driver.get('SELECT name FROM companies WHERE id = $1', [companyId]);
    const companyName = companyRow?.name || 'Trusent Consulting Pvt Ltd';
    const defaultSubject =
      payload.mailSubject ||
      `Welcome to ${companyName} — Action Required: Upload Onboarding & Statutory Docs (${payload.employeeName})`;
    const defaultBody =
      payload.mailBody ||
      `Dear ${payload.employeeName},\n\nWelcome to ${companyName}! Please log into the Onboarding Portal to upload PAN, Aadhaar, Education Certificates, complete Digital Signature & Policy Acknowledgement Declaration, and submit Nomination, Insurance, UAN & PF details prior to ${payload.joiningDate}.`;

    await driver.run(
      `INSERT INTO onboarding_records (
         id, company_id, employee_name, email, designation, department, city, joining_date,
         mail_draft_sent, mail_subject, mail_body, documents_uploaded, digital_signed,
         declaration_accepted, nomination_status, insurance_status, uan_number, pf_number, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
      [
        id,
        companyId,
        payload.employeeName,
        payload.email,
        payload.designation || 'Associate Consultant',
        payload.department || 'Engineering',
        payload.city || 'Gurugram',
        payload.joiningDate || '01 Jan 2027',
        Boolean(payload.mailDraftSent),
        defaultSubject,
        defaultBody,
        Boolean(payload.documentsUploaded),
        Boolean(payload.digitalSigned),
        Boolean(payload.declarationAccepted),
        payload.nominationStatus || 'Pending',
        payload.insuranceStatus || 'Pending',
        payload.uanNumber || '',
        payload.pfNumber || '',
        payload.status || (payload.mailDraftSent ? 'Mail Sent · Awaiting Docs' : 'Draft Created'),
      ]
    );

    const row = await driver.get('SELECT * FROM onboarding_records WHERE id = $1', [id]);
    return mapOnboardingRow(row);
  }

  async function updateOnboardingRecord(id, patch) {
    const row = await driver.get('SELECT * FROM onboarding_records WHERE id = $1', [id]);
    if (!row) {
      const err = new Error('Onboarding record not found.');
      err.status = 404;
      throw err;
    }
    const current = mapOnboardingRow(row);
    const next = {
      ...current,
      ...patch,
    };

    const allStatutoryDone =
      next.documentsUploaded &&
      next.digitalSigned &&
      next.declarationAccepted &&
      next.nominationStatus === 'Submitted' &&
      Boolean(next.uanNumber) &&
      Boolean(next.pfNumber);

    const computedStatus =
      patch.status ||
      (allStatutoryDone
        ? 'Completed'
        : next.digitalSigned && next.declarationAccepted
        ? 'Verified · Statutory Pending'
        : next.documentsUploaded
        ? 'Awaiting Signature'
        : next.mailDraftSent
        ? 'Mail Sent · Awaiting Docs'
        : 'Draft Created');

    await driver.run(
      `UPDATE onboarding_records SET
         employee_name = $1, email = $2, designation = $3, department = $4, city = $5,
         joining_date = $6, mail_draft_sent = $7, mail_subject = $8, mail_body = $9,
         documents_uploaded = $10, digital_signed = $11, declaration_accepted = $12,
         nomination_status = $13, insurance_status = $14, uan_number = $15, pf_number = $16, status = $17
       WHERE id = $18`,
      [
        next.employeeName,
        next.email,
        next.designation,
        next.department,
        next.city,
        next.joiningDate,
        Boolean(next.mailDraftSent),
        next.mailSubject,
        next.mailBody,
        Boolean(next.documentsUploaded),
        Boolean(next.digitalSigned),
        Boolean(next.declarationAccepted),
        next.nominationStatus,
        next.insuranceStatus,
        next.uanNumber,
        next.pfNumber,
        computedStatus,
        id,
      ]
    );
    const updated = await driver.get('SELECT * FROM onboarding_records WHERE id = $1', [id]);
    return mapOnboardingRow(updated);
  }

  async function deleteOnboardingRecord(id) {
    await driver.run('DELETE FROM onboarding_records WHERE id = $1', [id]);
    return { deletedId: id };
  }

  return {
    addEmployee,
    updateEmployee,
    deleteEmployee,
    saveProfile,
    punchAttendance,
    proxyPunchAttendance,
    submitRegularization,
    updateRegularizationStatus,
    deleteRegularization,
    createOnboardingRecord,
    updateOnboardingRecord,
    deleteOnboardingRecord,
  };
}
