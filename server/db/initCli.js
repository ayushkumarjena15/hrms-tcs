import { assertSafeConfig } from '../config.js';
import { closeDatabase, ensureDatabaseReady, getStore } from './pool.js';

const shouldReset = process.argv.includes('--reset');

async function main() {
  assertSafeConfig();
  await ensureDatabaseReady();

  if (shouldReset) {
    await getStore().resetAndReseed();
    console.log('[HRMS DB] Schema reset and seed data restored cleanly.');
  }

  const status = await getStore().getDbStatus();
  console.log('[HRMS DB Status]', JSON.stringify(status, null, 2));
  await closeDatabase();
}

main().catch(async (err) => {
  console.error('[HRMS DB Init Error]', err.message);
  await closeDatabase();
  process.exit(1);
});
