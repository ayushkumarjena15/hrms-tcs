import { hashPassword, signAuthToken, verifyPassword } from '../../utils/auth.js';
import { computeNextPrefixedId, mapUserRow } from '../mappers.js';
import { SEED_USERS } from '../seedData.js';

const VALID_ROLES = new Set(['super_admin', 'admin', 'hr_admin', 'ops_admin', 'manager', 'employee']);

export function createAuthRepository(driver) {
  async function getUserById(id) {
    const row = await driver.get('SELECT * FROM users WHERE id = $1', [id]);
    return mapUserRow(row);
  }

  async function listUsers() {
    const rows = await driver.all('SELECT * FROM users ORDER BY id ASC');
    return rows.map(mapUserRow);
  }

  async function authenticateUser(identifier, password) {
    const normalized = String(identifier || '').trim().toLowerCase();
    const row = await driver.get(
      'SELECT * FROM users WHERE LOWER(email) = $1 OR LOWER(employee_id) = $2',
      [normalized, normalized]
    );
    if (!row || !row.is_active) return null;
    if (!verifyPassword(password, row.password_hash)) return null;

    await driver.run('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1', [row.id]);
    const user = mapUserRow(row);
    const token = signAuthToken(user);
    return { user, token };
  }

  async function ssoLogin({ provider, email, roleHint }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedRole = roleHint && VALID_ROLES.has(roleHint) ? roleHint : '';

    let row = null;
    if (normalizedEmail) {
      row = await driver.get('SELECT * FROM users WHERE LOWER(email) = $1', [normalizedEmail]);
    }
    if (!row && normalizedRole) {
      const seedMatch = SEED_USERS.find((u) => u.role === normalizedRole);
      if (seedMatch) {
        row = await driver.get('SELECT * FROM users WHERE LOWER(email) = $1', [seedMatch.email.toLowerCase()]);
      }
    }

    if (!row && normalizedEmail) {
      if (!normalizedEmail.endsWith('@company.com') && !normalizedEmail.endsWith('@trusent.com')) {
        const err = new Error('Corporate SSO requires an authorized @company.com or @trusent.com account.');
        err.status = 403;
        throw err;
      }
      const existingUsers = await driver.all('SELECT id FROM users');
      const existingEmps = await driver.all('SELECT id FROM employees');
      const id = `usr-${existingUsers.length + 10}`;
      const employeeId = computeNextPrefixedId(existingEmps, 'EMP', 1007);
      const displayName = normalizedEmail
        .split('@')[0]
        .split(/[._-]/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ') || 'Corporate Member';

      await driver.tx(async (runner) => {
        await runner.run(
          `INSERT INTO users (id, employee_id, email, name, role, designation, department, password_hash, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [id, employeeId, normalizedEmail, displayName, 'employee', 'Associate Consultant', 'Operations', hashPassword('sso-managed'), true]
        );
        await runner.run(
          `INSERT INTO employees (id, name, designation, department, location, city, employment_type, reporting_manager_id, email, status, check_in, salary_monthly)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [employeeId, displayName, 'Associate Consultant', 'Operations', 'Gurugram Office', 'Gurugram', 'Full-Time Employee', 'EMP1006', normalizedEmail, 'Present', '09:30 AM', 70000]
        );
      });
      row = await driver.get('SELECT * FROM users WHERE id = $1', [id]);
    }

    if (!row || !row.is_active) {
      const err = new Error('No active SSO account matched your identity.');
      err.status = 401;
      throw err;
    }

    await driver.run('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1', [row.id]);
    const user = mapUserRow(row);
    const token = signAuthToken(user);
    return { user, token, provider: provider || 'Corporate SSO' };
  }

  async function registerUser({ name, email, employeeId, designation, department, password, role }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanEmpId = String(employeeId || '').trim().toUpperCase();
    const cleanRole = role && VALID_ROLES.has(role) ? role : 'employee';

    const existing = await driver.get(
      'SELECT id FROM users WHERE LOWER(email) = $1 OR LOWER(employee_id) = $2',
      [cleanEmail, cleanEmpId.toLowerCase()]
    );
    if (existing) {
      const err = new Error('An account with this Email or Employee ID already exists.');
      err.status = 409;
      throw err;
    }

    const userRows = await driver.all('SELECT id FROM users');
    const id = `usr-${userRows.length + 10}`;
    const finalEmpId = cleanEmpId || computeNextPrefixedId(await driver.all('SELECT id FROM employees'), 'EMP', 1007);

    await driver.tx(async (runner) => {
      await runner.run(
        `INSERT INTO users (id, employee_id, email, name, role, designation, department, password_hash, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          id,
          finalEmpId,
          cleanEmail,
          name.trim(),
          cleanRole,
          designation || 'Software Engineer',
          department || 'Engineering',
          hashPassword(password),
          true,
        ]
      );

      const empExists = await runner.get('SELECT id FROM employees WHERE id = $1', [finalEmpId]);
      if (!empExists) {
        await runner.run(
          `INSERT INTO employees (id, name, designation, department, location, city, employment_type, reporting_manager_id, email, status, check_in, salary_monthly)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [finalEmpId, name.trim(), designation || 'Software Engineer', department || 'Engineering', 'Gurugram Office', 'Gurugram', 'Full-Time Employee', 'EMP1006', cleanEmail, 'Present', '09:30 AM', 72000]
        );
      }
    });

    const user = await getUserById(id);
    const token = signAuthToken(user);
    return { user, token };
  }

  async function changePassword(userId, currentPassword, newPassword) {
    const row = await driver.get('SELECT * FROM users WHERE id = $1', [userId]);
    if (!row) {
      const err = new Error('User not found.');
      err.status = 404;
      throw err;
    }
    if (!verifyPassword(currentPassword, row.password_hash)) {
      const err = new Error('Current password is incorrect.');
      err.status = 400;
      throw err;
    }
    await driver.run('UPDATE users SET password_hash = $1 WHERE id = $2', [hashPassword(newPassword), userId]);
    return { updated: true };
  }

  async function updateUserRole(userId, { role, isActive, designation, department }) {
    const existing = await driver.get('SELECT * FROM users WHERE id = $1', [userId]);
    if (!existing) {
      const err = new Error('User not found.');
      err.status = 404;
      throw err;
    }
    const nextRole = role && VALID_ROLES.has(role) ? role : existing.role;
    const nextActive = typeof isActive === 'boolean' ? isActive : Boolean(existing.is_active);
    await driver.run(
      `UPDATE users SET role = $1, is_active = $2, designation = $3, department = $4 WHERE id = $5`,
      [nextRole, nextActive, designation || existing.designation, department || existing.department, userId]
    );
    return getUserById(userId);
  }

  return {
    getUserById,
    listUsers,
    authenticateUser,
    ssoLogin,
    registerUser,
    changePassword,
    updateUserRole,
  };
}
