import { parseArgs } from 'node:util';
import { assertSafeConfig } from '../config.js';
import { createTemporaryPassword, hashPassword } from '../utils/auth.js';
import { closeDatabase, ensureDatabaseReady, getActiveDriver } from './pool.js';
import { cleanEmail, insertUser } from './repositories/authRepo.js';

/** Creates the first Super Admin of a new company database. */
export async function createSuperAdmin(values) {
  if (!values.name || !values.email) {
    throw new Error('A full name and an email are needed to create the Super Admin.');
  }
  assertSafeConfig();
  await ensureDatabaseReady();
  const driver = getActiveDriver();
  if (await driver.get('SELECT id FROM users WHERE role = $1', ['super_admin'])) {
    throw new Error('A Super Admin already exists. Sign in as that person to add others.');
  }
  const password = createTemporaryPassword();
  await insertUser(driver, {
    employeeId: 'SUPERADMIN',
    email: cleanEmail(values.email),
    name: values.name.trim(),
    role: 'super_admin',
    designation: 'Super Administrator',
    department: 'Administration',
    passwordHash: await hashPassword(password),
    temporary: true,
  });
  console.log(`Super Admin created.\nEmployee code for login: SUPERADMIN\nTemporary password (shown once): ${password}`);
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { name: { type: 'string' }, email: { type: 'string' } } });
  createSuperAdmin(values)
    .catch((err) => {
      console.error(err.message);
      process.exitCode = 1;
    })
    .finally(closeDatabase);
}
