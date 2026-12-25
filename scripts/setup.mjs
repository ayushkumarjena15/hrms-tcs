import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ENV_PATH = fileURLToPath(new URL('../server/.env', import.meta.url));

/** Creates server/.env for testing on this computer. An existing file is never changed. */
export function ensureLocalEnv() {
  if (fs.existsSync(ENV_PATH)) return false;
  const secret = crypto.randomBytes(48).toString('base64url');
  fs.writeFileSync(
    ENV_PATH,
    `# For testing on this computer only. See .env.example for the live site.\nPORT=5000\nDEMO_MODE=true\nAUTH_SECRET=${secret}\nDATABASE_URL=\n`
  );
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(ensureLocalEnv() ? 'Created server/.env in demo mode.' : 'server/.env already exists. Nothing changed.');
}
