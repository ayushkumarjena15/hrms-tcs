import {
  computeNextPrefixedId,
  mapEmployeeRow,
  mapOnboardingRow,
  mapPunchStateRow,
  mapRegularizationRow,
  parseJsonSafe,
} from '../mappers.js';
import { DEFAULT_ATTENDANCE_CONFIG } from './seedRepo.js';

export function createWorkforceRepository(driver) {
  async function addEmployee({
    name,
    designation,
    department,
    location,
    city,
    employmentType,
    reportingManagerId,
    email,
    salaryMonthly,
  }) {
    const existing = await driver.all('SELECT id FROM employees');
    const id = computeNextPrefixedId(existing, 'EMP', 1007);
    const derivedCity = city || (String(location || '').includes('Bengaluru') ? 'Bengaluru' : String(location || '').includes('Mumbai') ? 'Mumbai' : 'Gurugram');

    await driver.run(
      `INSERT INTO employees (
         id, name, designation, department, location, city, employment_type, reporting_manager_id, email, status, check_in, salary_monthly
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        id,
        name,
        designation,
        department,
        location || `${derivedCity} Office`,
        derivedCity,
        employmentType || 'Full-Time Employee',
        reportingManagerId || 'EMP1006',
        email,
        'Present',
        '09:30 AM',
        Number(salaryMonthly || 70000),
      ]
    );

    const row = await driver.get('SELECT * FROM employees WHERE id = $1', [id]);
    return mapEmployeeRow(row);
  }

  async function saveProfile(personaKey, employeeId, profileData) {
    await driver.run(
      `INSERT INTO employee_profiles (persona_key, employee_id, profile_data, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (persona_key) DO UPDATE SET
         employee_id = EXCLUDED.employee_id,
         profile_data = EXCLUDED.profile_data,
         updated_at = CURRENT_TIMESTAMP`,
      [personaKey, employeeId || 'EMP1001', JSON.stringify(profileData || {})]
    );
    const row = await driver.get('SELECT * FROM employee_profiles WHERE persona_key = $1', [personaKey]);
    return parseJsonSafe(row?.profile_data, {});
  }

  async function punchAttendance({ employeeId = 'EMP1001', location = 'Gurugram Office' }) {
    const current = await driver.get('SELECT * FROM punch_state WHERE employee_id = $1', [employeeId]);
    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const nextCheckedIn = current ? !Boolean(current.is_checked_in) : true;

    if (nextCheckedIn) {
      await driver.run(
        `INSERT INTO punch_state (employee_id, is_checked_in, check_in_time, check_out_time, total_hours, last_punch_out, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
         ON CONFLICT (employee_id) DO UPDATE SET
           is_checked_in = EXCLUDED.is_checked_in,
           check_in_time = EXCLUDED.check_in_time,
           check_out_time = EXCLUDED.check_out_time,
           updated_at = CURRENT_TIMESTAMP`,
        [employeeId, true, nowTime, null, current?.total_hours || '00h 01m', current?.last_punch_out || null]
      );
      await driver.run(
        `INSERT INTO punch_logs (employee_id, action, event_time, work_location) VALUES ($1, $2, $3, $4)`,
        [employeeId, 'Check-In', nowTime, location]
      );
    } else {
      await driver.run(
        `UPDATE punch_state
         SET is_checked_in = $1, check_out_time = $2, last_punch_out = $3, total_hours = $4, updated_at = CURRENT_TIMESTAMP
         WHERE employee_id = $5`,
        [false, nowTime, `${nowTime} (Today)`, '08h 42m', employeeId]
      );
      await driver.run(
        `INSERT INTO punch_logs (employee_id, action, event_time, work_location) VALUES ($1, $2, $3, $4)`,
        [employeeId, 'Check-Out', nowTime, location]
      );
    }

    const updated = await driver.get('SELECT * FROM punch_state WHERE employee_id = $1', [employeeId]);
    const logs = await driver.all('SELECT * FROM punch_logs ORDER BY id DESC LIMIT 12');
    return {
      punchState: mapPunchStateRow(updated),
      punchLogs: logs.map((l) => ({
        id: l.id,
        employeeId: l.employee_id,
        action: l.action,
        time: l.event_time,
        location: l.work_location || 'Gurugram Office',
      })),
    };
  }

  async function submitRegularization({ employeeId = 'EMP1001', mode, modeLabel, dates, summary, session, reason }) {
    const cfgRow = await driver.get('SELECT value FROM app_settings WHERE key = $1', ['attendanceConfig']);
    const cfg = cfgRow ? parseJsonSafe(cfgRow.value, DEFAULT_ATTENDANCE_CONFIG) : DEFAULT_ATTENDANCE_CONFIG;
    if (cfg.regularizationEnabled === false) {
      const err = new Error('Attendance regularization is currently disabled by company policy.');
      err.status = 400;
      throw err;
    }

    const existing = await driver.all('SELECT id FROM attendance_regularizations');
    const id = computeNextPrefixedId(existing, 'REG-', 201);
    await driver.run(
      `INSERT INTO attendance_regularizations (id, employee_id, mode, mode_label, dates, summary, session, reason, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [id, employeeId, mode, modeLabel, JSON.stringify(dates || []), summary, session, reason, 'Pending']
    );
    const row = await driver.get('SELECT * FROM attendance_regularizations WHERE id = $1', [id]);
    return mapRegularizationRow(row);
  }

  async function updateRegularizationStatus(id, status) {
    await driver.run('UPDATE attendance_regularizations SET status = $1 WHERE id = $2', [status, id]);
    const row = await driver.get('SELECT * FROM attendance_regularizations WHERE id = $1', [id]);
    return row ? mapRegularizationRow(row) : null;
  }

  async function deleteRegularization(id) {
    await driver.run('DELETE FROM attendance_regularizations WHERE id = $1', [id]);
    return { deletedId: id };
  }

  async function createOnboardingRecord(payload) {
    const existing = await driver.all('SELECT id FROM onboarding_records');
    const id = computeNextPrefixedId(existing, 'ONB-', 101);
    const defaultSubject =
      payload.mailSubject ||
      `Welcome to Trusent Consulting — Action Required: Upload Onboarding & Statutory Docs (${payload.employeeName})`;
    const defaultBody =
      payload.mailBody ||
      `Dear ${payload.employeeName},\n\nWelcome to Trusent Consulting Pvt Ltd! Please log into the Onboarding Portal to upload PAN, Aadhaar, Education Certificates, complete Digital Signature & Policy Acknowledgement Declaration, and submit Nomination, Insurance, UAN & PF details prior to ${payload.joiningDate}.`;

    await driver.run(
      `INSERT INTO onboarding_records (
         id, employee_name, email, designation, department, city, joining_date,
         mail_draft_sent, mail_subject, mail_body, documents_uploaded, digital_signed,
         declaration_accepted, nomination_status, insurance_status, uan_number, pf_number, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
      [
        id,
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
    saveProfile,
    punchAttendance,
    submitRegularization,
    updateRegularizationStatus,
    deleteRegularization,
    createOnboardingRecord,
    updateOnboardingRecord,
    deleteOnboardingRecord,
  };
}
