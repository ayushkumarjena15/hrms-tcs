import {
  computeNextPrefixedId,
  mapEmployeeRow,
  mapPunchStateRow,
  mapRegularizationRow,
  parseJsonSafe,
} from '../mappers.js';

export function createWorkforceRepository(driver) {
  return {
    async addEmployee({ id, name, designation, department, location = 'Gurugram Office', email, salaryMonthly = 0 }) {
      return driver.tx(async (tx) => {
        const existing = await tx.all('SELECT id FROM employees');
        const nextId = id || computeNextPrefixedId(existing, 'EMP', 1006);
        await tx.run(
          `INSERT INTO employees (id, name, designation, department, location, email, status, check_in, salary_monthly)
           VALUES ($1, $2, $3, $4, $5, $6, 'Present', '09:30 AM', $7)`,
          [nextId, name.trim(), designation.trim(), department.trim(), location, email.trim(), Number(salaryMonthly || 0)]
        );
        const created = await tx.get('SELECT * FROM employees WHERE id = $1', [nextId]);
        return mapEmployeeRow(created);
      });
    },

    async saveProfile(personaKey, fields) {
      return driver.tx(async (tx) => {
        const row = await tx.get(
          'SELECT profile_data FROM employee_profiles WHERE persona_key = $1',
          [personaKey]
        );
        const merged = {
          ...parseJsonSafe(row?.profile_data, {}),
          ...fields,
        };
        const json = JSON.stringify(merged);
        const nowIso = new Date().toISOString();
        await tx.run(
          `INSERT INTO employee_profiles (persona_key, employee_id, profile_data, updated_at)
           VALUES ($1, 'EMP1001', $2, $3)
           ON CONFLICT (persona_key)
           DO UPDATE SET profile_data = $2, updated_at = $3`,
          [personaKey, json, nowIso]
        );
        return merged;
      });
    },

    async punchAttendance({ employeeId = 'EMP1001', action, eventTime, workLocation = '' }) {
      const nowTime =
        eventTime ||
        new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
      const nowIso = new Date().toISOString();

      return driver.tx(async (tx) => {
        const current = await tx.get('SELECT * FROM punch_state WHERE employee_id = $1', [employeeId]);
        const isCheckedIn = action === 'IN';
        const checkInTime = isCheckedIn ? nowTime : current?.check_in_time || '09:15 AM';
        const checkOutTime = isCheckedIn ? null : nowTime;
        const totalHours = isCheckedIn ? '00h 01m' : current?.total_hours || '06h 14m';
        const lastPunchOut = isCheckedIn
          ? current?.last_punch_out || '06:31 PM (Yesterday)'
          : `${nowTime} (Today)`;

        await tx.run(
          `INSERT INTO punch_state (employee_id, is_checked_in, check_in_time, check_out_time, total_hours, last_punch_out, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (employee_id)
           DO UPDATE SET
             is_checked_in = $2,
             check_in_time = $3,
             check_out_time = $4,
             total_hours = $5,
             last_punch_out = $6,
             updated_at = $7`,
          [employeeId, isCheckedIn, checkInTime, checkOutTime, totalHours, lastPunchOut, nowIso]
        );

        await tx.run(
          `INSERT INTO punch_logs (employee_id, action, event_time, work_location, created_at)
           VALUES ($1, $2, $3, $4, $5)`,
          [employeeId, action, nowTime, workLocation, nowIso]
        );

        const updated = await tx.get('SELECT * FROM punch_state WHERE employee_id = $1', [employeeId]);
        return mapPunchStateRow(updated);
      });
    },

    async submitRegularization({
      id = `REG-${Date.now()}`,
      employeeId = 'EMP1001',
      mode,
      modeLabel,
      dates = [],
      summary,
      session = 'Missed Check-Out',
      reason,
    }) {
      const nowIso = new Date().toISOString();
      await driver.run(
        `INSERT INTO attendance_regularizations
          (id, employee_id, mode, mode_label, dates, summary, session, reason, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Pending', $9)`,
        [
          id,
          employeeId,
          mode,
          modeLabel || mode,
          JSON.stringify(dates),
          summary || `${dates.length} day(s)`,
          session,
          reason.trim(),
          nowIso,
        ]
      );
      const created = await driver.get('SELECT * FROM attendance_regularizations WHERE id = $1', [id]);
      return mapRegularizationRow(created);
    },

    async deleteRegularization(id) {
      await driver.run('DELETE FROM attendance_regularizations WHERE id = $1', [id]);
      return { deletedId: id };
    },
  };
}
