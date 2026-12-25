import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import dotenv from 'dotenv';
import { createPrompt } from '../utils/prompt.js';

const LIVE_ENV = fileURLToPath(new URL('../.env.live', import.meta.url));

const old = fs.existsSync(LIVE_ENV) ? dotenv.parse(fs.readFileSync(LIVE_ENV)) : {};

const { values: options } = parseArgs({
  options: {
    // The id in the project's address, https://<ref>.supabase.co. Remembered after the first time.
    ref: { type: 'string', default: old.DATABASE_URL?.match(/postgres\.([a-z0-9]+):/)?.[1] },
    // The pooled address. The direct one (db.<ref>.supabase.co) is IPv6 only and does not work from Vercel.
    host: { type: 'string', default: 'aws-1-eu-west-1.pooler.supabase.com:6543' },
  },
});

const { ask, close } = createPrompt();

/** Prepares the live Supabase database and saves its settings in server/.env.live. */
async function main() {
  options.ref ||= await ask('Supabase project id (the first part of https://<id>.supabase.co): ');
  if (!/^[a-z0-9]+$/.test(options.ref)) throw new Error('The project id is not valid. Nothing was changed.');
  console.log(`Supabase project: ${options.ref}`);
  const password = await ask('Database password (hidden while you type): ', { secret: true });
  if (!password) throw new Error('No password entered. Nothing was changed.');

  const live = {
    ...old,
    PORT: '5000',
    DEMO_MODE: 'false',
    AUTH_SECRET: old.AUTH_SECRET || crypto.randomBytes(48).toString('base64url'),
    DATABASE_URL: `postgresql://postgres.${options.ref}:${encodeURIComponent(password)}@${options.host}/postgres`,
  };
  // Set before the server code is loaded, so the demo settings in server/.env are not used here.
  Object.assign(process.env, live);
  const { ensureDatabaseReady, getActiveDriver, closeDatabase } = await import('./pool.js');
  const { createSuperAdmin } = await import('./createAdminCli.js');

  try {
    const driver = getActiveDriver();
    const tables = await driver.all("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    if (tables.length && !tables.some((t) => t.tablename === 'database_audit')) {
      throw new Error('This Supabase project already has tables from something else. Use a new, empty project. Nothing was changed.');
    }
    console.log('Connected. Preparing the tables...');
    await ensureDatabaseReady();
    fs.writeFileSync(
      LIVE_ENV,
      `# Live database. Secret: never share or commit this file.\n${Object.entries(live).map(([k, v]) => `${k}=${v}`).join('\n')}\n`,
      { mode: 0o600 }
    );
    console.log('Tables are ready. Settings saved in server/.env.live.');

    if (await driver.get('SELECT id FROM users WHERE role = $1', ['super_admin'])) {
      console.log('A Super Admin already exists.');
    } else {
      console.log('\nCreate the first Super Admin:');
      await createSuperAdmin({ name: await ask('Full name: '), email: await ask('Email: ') });
    }
    console.log('\nDone. Start the app on this database with: npm.cmd run dev:live');
  } finally {
    await closeDatabase();
  }
}

main()
  .catch((err) => {
    console.error(err.code === '28P01' ? 'The database password is wrong. Nothing was changed.' : err.message);
    process.exitCode = 1;
  })
  .finally(close);
