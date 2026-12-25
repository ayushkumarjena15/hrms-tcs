import crypto from 'node:crypto';
import {
  createTemporaryPassword,
  hashPassword,
  signAuthToken,
  verifyPassword,
} from '../../utils/auth.js';
import { httpError } from '../../utils/httpError.js';
import { PASSWORD_RULES } from '../../utils/passwordRules.js';
import { computeNextPrefixedId, mapUserRow } from '../mappers.js';
import { SEED_USERS } from '../seedData.js';

const VALID_ROLES = new Set(['super_admin', 'hr_admin', 'manager', 'employee']);
const ADMIN_ROLES = new Set(['super_admin', 'hr_admin']);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Checked when the account does not exist, so the reply takes the same time either way.
const UNKNOWN_ACCOUNT_HASH = await hashPassword(crypto.randomBytes(16).toString('hex'));

export function cleanEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (!EMAIL.test(email)) throw httpError(400, 'Please enter a valid work email.');
  return email;
}

function assertStrongPassword(password) {
  const missing = PASSWORD_RULES.filter(({ test }) => !test(String(password)));
  if (missing.length) throw httpError(400, `The password still needs: ${missing.map((r) => r.label).join(', ')}.`);
}

/** Hash the password before opening a transaction: hashing is slow and would hold it open. */
export async function insertUser(
  runner,
  { companyId, employeeId, email, name, role, designation, department, passwordHash, temporary }
) {
  const taken = await runner.get('SELECT id FROM users WHERE LOWER(email) = $1 OR LOWER(employee_id) = $2', [
    email,
    employeeId.toLowerCase(),
  ]);
  if (taken) throw httpError(409, 'An account with this email or employee ID already exists.');
  const id = `usr-${crypto.randomUUID()}`;
  const storedCompanyId =
    role === 'super_admin' ? (companyId === undefined ? null : companyId) : companyId || 'cmp-trusent';
  await runner.run(
    `INSERT INTO users (id, company_id, employee_id, email, name, role, designation, department, password_hash, is_active, must_change_password)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [id, storedCompanyId, employeeId, email, name, role, designation, department, passwordHash, true, Boolean(temporary)]
  );
  return id;
}

export function createAuthRepository(driver) {
  async function getUserById(id) {
    return mapUserRow(await driver.get('SELECT * FROM users WHERE id = $1', [id]));
  }

  async function getSessionUser(id, sessionVersion) {
    const row = await driver.get('SELECT * FROM users WHERE id = $1', [id]);
    return row && row.is_active && Number(row.session_version) === sessionVersion ? mapUserRow(row) : null;
  }

  async function listUsers(companyId, actorRole = 'hr_admin') {
    const cid = companyId || 'cmp-trusent';
    const rows =
      actorRole === 'super_admin'
        ? await driver.all("SELECT * FROM users WHERE company_id = $1 OR role = 'super_admin' ORDER BY id ASC", [cid])
        : await driver.all('SELECT * FROM users WHERE company_id = $1 ORDER BY id ASC', [cid]);
    return rows.map(mapUserRow);
  }

  async function authenticateUser(employeeCode, password) {
    const row = await driver.get('SELECT * FROM users WHERE LOWER(employee_id) = $1', [employeeCode.trim().toLowerCase()]);
    const matches = await verifyPassword(password, row?.password_hash || UNKNOWN_ACCOUNT_HASH);
    if (!row || !row.is_active || !matches) return null;

    await driver.run('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1', [row.id]);
    const user = mapUserRow(row);
    return { user, token: signAuthToken(user, Number(row.session_version)) };
  }

  /** Demo mode only. Changes nothing in the account, so its real password keeps working. */
  async function openDemoAccount(role) {
    const account = SEED_USERS.find((user) => user.role === role);
    if (!account) throw httpError(400, 'Role is not valid.');
    const row = await driver.get('SELECT * FROM users WHERE id = $1', [account.id]);
    if (!row?.is_active) throw httpError(404, `The demo account ${account.name} was deleted or blocked.`);
    const user = { ...mapUserRow(row), mustChangePassword: false };
    return { user, token: signAuthToken(user, Number(row.session_version), 'demo') };
  }

  /** Demo mode only. Always creates an employee, with a new employee ID. */
  async function registerUser({ name, email, designation, department, password }) {
    assertStrongPassword(password);
    const employeeId = computeNextPrefixedId(await driver.all('SELECT id FROM employees'), 'EMP', 1007);
    const person = {
      employeeId,
      email: cleanEmail(email),
      name: String(name).trim(),
      designation: designation || 'Software Engineer',
      department: department || 'Engineering',
    };
    const passwordHash = await hashPassword(password);
    const id = await driver.tx(async (runner) => {
      const userId = await insertUser(runner, { ...person, role: 'employee', passwordHash });
      const joiningDate = new Date().toISOString().slice(0, 10);
      await runner.run('INSERT INTO employees (id, name, designation, department, email, joining_date) VALUES ($1, $2, $3, $4, $5, $6)', [
        employeeId,
        person.name,
        person.designation,
        person.department,
        person.email,
        joiningDate,
      ]);
      return userId;
    });
    const user = await getUserById(id);
    return { user, token: signAuthToken(user, 1) };
  }

  async function setPassword(userId, password, temporary) {
    await driver.run(
      `UPDATE users SET password_hash = $1, must_change_password = $2, session_version = session_version + 1 WHERE id = $3`,
      [await hashPassword(password), temporary, userId]
    );
  }

  /** Finished or skipped: the first-use tutorial does not open by itself again, on any device. */
  async function finishTutorial(userId) {
    await driver.run('UPDATE users SET tutorial_done = $1 WHERE id = $2', [true, userId]);
  }

  async function changePassword(userId, currentPassword, newPassword) {
    assertStrongPassword(newPassword);
    if (currentPassword === newPassword) throw httpError(400, 'Please choose a password you have not used here.');
    const row = await driver.get('SELECT * FROM users WHERE id = $1', [userId]);
    if (!(await verifyPassword(currentPassword, row?.password_hash))) {
      throw httpError(400, 'Current password is incorrect.');
    }
    await setPassword(userId, newPassword, false);
    const updated = await driver.get('SELECT * FROM users WHERE id = $1', [userId]);
    const user = mapUserRow(updated);
    // Other devices are signed out. This one continues with the new token.
    return { updated: true, user, token: signAuthToken(user, Number(updated.session_version)) };
  }

  /** Checks the password again and returns a short-lived key for the database console. */
  async function unlockDatabase(userId, password) {
    const row = await driver.get('SELECT * FROM users WHERE id = $1', [userId]);
    if (!(await verifyPassword(password, row?.password_hash))) throw httpError(400, 'Password is incorrect.');
    return signAuthToken(mapUserRow(row), Number(row.session_version), 'database');
  }

  async function getManageableLogin(actor, employeeId, activeCompanyId) {
    const emp = await driver.get('SELECT * FROM employees WHERE id = $1', [employeeId]);
    const row = await driver.get('SELECT * FROM users WHERE employee_id = $1', [employeeId]);
    const targetCompanyId = emp?.company_id || row?.company_id || 'cmp-trusent';

    if (row?.id === actor.id) throw httpError(403, 'Use Settings to change your own login.');
    if (actor.role !== 'super_admin') {
      const actorCompanyId = actor.companyId || 'cmp-trusent';
      if (targetCompanyId !== actorCompanyId) {
        throw httpError(403, 'You can only give or manage access within your own company.');
      }
    } else if (activeCompanyId && targetCompanyId !== activeCompanyId) {
      throw httpError(403, 'This employee belongs to another company. Switch companies to manage their login.');
    }
    if (row && ADMIN_ROLES.has(row.role) && actor.role !== 'super_admin') {
      throw httpError(403, 'Only a Super Admin can manage an admin login.');
    }
    return { row, emp };
  }

  /** Creates the employee's login, or resets its password. The temporary password is returned once and never stored. */
  async function issueLogin(actor, employeeId, activeCompanyId) {
    const { row: existing, emp } = await getManageableLogin(actor, employeeId, activeCompanyId);
    const temporaryPassword = createTemporaryPassword();
    if (existing) {
      await setPassword(existing.id, temporaryPassword, true);
      return { user: await getUserById(existing.id), temporaryPassword };
    }
    if (!emp) throw httpError(404, 'Employee not found.');
    const id = await insertUser(driver, {
      companyId: emp.company_id || activeCompanyId || 'cmp-trusent',
      employeeId,
      email: cleanEmail(emp.email),
      name: emp.name,
      role: 'employee',
      designation: emp.designation,
      department: emp.department,
      passwordHash: await hashPassword(temporaryPassword),
      temporary: true,
    });
    return { user: await getUserById(id), temporaryPassword };
  }

  async function setLoginActive(actor, employeeId, isActive, activeCompanyId) {
    const { row } = await getManageableLogin(actor, employeeId, activeCompanyId);
    if (!row) throw httpError(404, 'This employee has no login yet.');
    await driver.run('UPDATE users SET is_active = $1, session_version = session_version + 1 WHERE id = $2', [
      Boolean(isActive),
      row.id,
    ]);
    return getUserById(row.id);
  }

  async function updateUserRole(actor, userId, role, activeCompanyId) {
    if (!VALID_ROLES.has(role)) throw httpError(400, 'Role is not valid.');
    if (actor.id === userId) throw httpError(403, 'You cannot change your own role.');
    const existing = await getUserById(userId);
    if (!existing) throw httpError(404, 'User not found.');
    const targetCompanyId = existing.companyId || 'cmp-trusent';

    if (actor.role !== 'super_admin') {
      const actorCompanyId = actor.companyId || 'cmp-trusent';
      if (targetCompanyId !== actorCompanyId) {
        throw httpError(403, 'You can only manage user access within your own company.');
      }
      if (ADMIN_ROLES.has(existing.role) || ADMIN_ROLES.has(role)) {
        throw httpError(403, 'Only a Super Admin can grant or change admin roles.');
      }
    } else if (activeCompanyId && existing.companyId && existing.companyId !== activeCompanyId) {
      throw httpError(403, 'Switch companies to change roles in another company.');
    }

    const nextCompanyId = role === 'super_admin' ? null : existing.companyId || 'cmp-trusent';
    await driver.run('UPDATE users SET role = $1, company_id = $2, session_version = session_version + 1 WHERE id = $3', [
      role,
      nextCompanyId,
      userId,
    ]);
    return getUserById(userId);
  }

  return {
    getSessionUser,
    listUsers,
    authenticateUser,
    registerUser,
    openDemoAccount,
    changePassword,
    finishTutorial,
    unlockDatabase,
    issueLogin,
    setLoginActive,
    updateUserRole,
  };
}
