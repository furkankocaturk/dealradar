import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const dirs = ['src', 'dashboard'];
const files = [];

for (const dir of dirs) {
  for (const name of await readdir(dir)) {
    if (name.endsWith('.js')) files.push(join(dir, name));
  }
}

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log(`Syntax OK: ${files.length} files`);
