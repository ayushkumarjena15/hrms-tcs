import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureLocalEnv } from './setup.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
ensureLocalEnv();

// --live uses the real database from server/.env.live, without demo accounts.
if (process.argv.includes('--live')) {
  if (!fs.existsSync(path.join(rootDir, 'server', '.env.live'))) {
    console.error('Run "npm run connect-supabase" first.');
    process.exit(1);
  }
  process.env.DOTENV_CONFIG_PATH = '.env.live';
  process.env.VITE_DEMO_MODE = 'false';
}

const isWin = process.platform === 'win32';
const npmBin = isWin ? 'npm.cmd' : 'npm';

const processes = [
  spawn(npmBin, ['--prefix', 'server', 'run', 'dev'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: isWin,
  }),
  spawn(npmBin, ['--prefix', 'client', 'run', 'dev'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: isWin,
  }),
];

function shutdown(signal) {
  for (const child of processes) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const child of processes) {
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[dev] Child process exited with code ${code}`);
    }
  });
}
