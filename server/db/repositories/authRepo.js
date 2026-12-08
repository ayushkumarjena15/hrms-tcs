import { computeNextPrefixedId, mapUserRow } from '../mappers.js';
import { hashPassword, verifyPassword } from '../../utils/auth.js';

export function createAuthRepository(driver) {
  return {
    async getUserById(id) {
      const row = await driver.get('SELECT * FROM users WHERE id = $1', [id]);
      return mapUserRow(row);
    },

    async authenticateUser(identifier, password) {
      const cleanId = String(identifier || '').trim();
      if (!cleanId || !password) return { error: 'Email / Employee ID and password are required.' };

      const row = await driver.get(
        'SELECT * FROM users WHERE LOWER(email) = LOWER($1) OR UPPER(employee_id) = UPPER($2)',
        [cleanId, cleanId]
      );

      if (!row || !verifyPassword(password, row.password_hash)) {
        return { error: 'Invalid credentials. Check your email / Employee ID and password.' };
      }

      if (!row.is_active) {
        return { error: 'Your account is deactivated. Contact HR Admin.' };
      }

      const nowIso = new Date().toISOString();
      await driver.run('UPDATE users SET last_login_at = $1 WHERE id = $2', [nowIso, row.id]);
      const updated = await driver.get('SELECT * FROM users WHERE id = $1', [row.id]);
      return { user: mapUserRow(updated) };
    },

    async registerUser({
      name,
      email,
      password,
      department = 'Engineering',
      designation = 'Software Engineer',
    }) {
      const cleanName = String(name || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanName || !cleanEmail || !password || String(password).length < 6) {
        return { error: 'Name, valid email, and password (at least 6 characters) are required.' };
      }

      return driver.tx(async (tx) => {
        const existingEmail = await tx.get(
          'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
          [cleanEmail]
        );
        if (existingEmail) {
          return { error: 'An account with this email already exists.' };
        }

        const empRows = await tx.all('SELECT id FROM employees');
        const existingEmp = await tx.get(
          'SELECT id FROM employees WHERE LOWER(email) = LOWER($1)',
          [cleanEmail]
        );
        const employeeId = existingEmp?.id || computeNextPrefixedId(empRows, 'EMP', 1006);

        if (!existingEmp) {
          await tx.run(
            `INSERT INTO employees (id, name, designation, department, location, email, status, check_in, salary_monthly)
             VALUES ($1, $2, $3, $4, 'Gurugram Office', $5, 'Present', '09:30 AM', 70000)`,
            [employeeId, cleanName, designation.trim(), department.trim(), cleanEmail]
          );
        }

        const userId = `usr-${Date.now()}`;
        const nowIso = new Date().toISOString();
        await tx.run(
          `INSERT INTO users (id, employee_id, email, name, role, designation, department, password_hash, is_active, last_login_at, created_at)
           VALUES ($1, $2, $3, $4, 'employee', $5, $6, $7, $8, $9, $9)`,
          [
            userId,
            employeeId,
            cleanEmail,
            cleanName,
            designation.trim(),
            department.trim(),
            hashPassword(password),
            true,
            nowIso,
          ]
        );

        const created = await tx.get('SELECT * FROM users WHERE id = $1', [userId]);
        return { user: mapUserRow(created) };
      });
    },

    async changePassword(userId, currentPassword, newPassword) {
      if (!currentPassword || !newPassword || String(newPassword).length < 6) {
        return { error: 'Current password and a new password (min 6 chars) are required.' };
      }
      const row = await driver.get('SELECT * FROM users WHERE id = $1', [userId]);
      if (!row || !verifyPassword(currentPassword, row.password_hash)) {
        return { error: 'Current password is incorrect.' };
      }
      await driver.run('UPDATE users SET password_hash = $1 WHERE id = $2', [
        hashPassword(newPassword),
        userId,
      ]);
      return { ok: true };
    },
  };
}
