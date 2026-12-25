import { assertSafeConfig } from '../config.js';
import { closeDatabase, ensureDatabaseReady, getStore } from './pool.js';

async function main() {
  assertSafeConfig();
  await ensureDatabaseReady();

  const status = await getStore().getDbStatus();
  console.log('[HRMS DB Status]', JSON.stringify(status, null, 2));
  await closeDatabase();
}

main().catch(async (err) => {
  console.error('[HRMS DB Init Error]', err.message);
  await closeDatabase();
  process.exit(1);
});
