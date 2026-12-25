import '../config.js';
import { createPostgresDriver, isPostgresConfigured } from './drivers/postgresDriver.js';
import { createSqliteDriver } from './drivers/sqliteDriver.js';
import { createHrmsStore } from './repositories/index.js';

let activeDriver = null;
let storeInstance = null;
let initPromise = null;

export function getActiveDriver() {
  if (!activeDriver) {
    activeDriver = isPostgresConfigured() ? createPostgresDriver() : createSqliteDriver();
  }
  return activeDriver;
}

export function getStore() {
  if (!storeInstance) {
    storeInstance = createHrmsStore(getActiveDriver());
  }
  return storeInstance;
}

export async function ensureDatabaseReady() {
  if (!initPromise) {
    initPromise = (async () => {
      const driver = getActiveDriver();
      await driver.initSchema();
      // Two servers may fill a new database at the same moment. The second one is refused and then finds it ready.
      await getStore().prepareData().catch(() => getStore().prepareData());
      return { ready: true, kind: driver.kind };
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function closeDatabase() {
  initPromise = null;
  storeInstance = null;
  if (activeDriver) {
    await activeDriver.close();
    activeDriver = null;
  }
}
