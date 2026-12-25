import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const live = process.argv.includes('--live');

/** Gives the Super Admin a new temporary password. For when the old one is lost. Use --live for the live site. */
async function main() {
  if (live) {
    const file = fileURLToPath(new URL('../.env.live', import.meta.url));
    if (!fs.existsSync(file)) throw new Error('Run "npm.cmd run connect-supabase" first.');
    // Set before the server code is loaded, so the settings in server/.env are not used here.
    Object.assign(process.env, dotenv.parse(fs.readFileSync(file)));
  }
  const { createTemporaryPassword, hashPassword } = await import('../utils/auth.js');
  const { closeDatabase, ensureDatabaseReady, getActiveDriver } = await import('./pool.js');
  try {
    await ensureDatabaseReady();
    const driver = getActiveDriver();
    const admins = await driver.all('SELECT id, employee_id FROM users WHERE role = $1', ['super_admin']);
    if (admins.length !== 1) throw new Error(`Found ${admins.length} Super Admins, expected 1. Nothing was changed.`);
    const password = createTemporaryPassword();
    await driver.run(
      'UPDATE users SET password_hash = $1, must_change_password = $2, session_version = session_version + 1 WHERE id = $3',
      [await hashPassword(password), true, admins[0].id]
    );
    console.log(`New password for the ${live ? 'LIVE SITE' : 'app on THIS COMPUTER'}.`);
    console.log(`Employee code for login: ${admins[0].employee_id}\nTemporary password (shown once): ${password}`);
  } finally {
    await closeDatabase();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
