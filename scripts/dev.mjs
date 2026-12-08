import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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
