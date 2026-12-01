import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const timestamp = new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
const target = join(root, 'backups', timestamp);
const wrangler = join(root, 'node_modules', '.bin', 'wrangler');
mkdirSync(target, { recursive: true, mode: 0o700 });

const result = spawnSync(
  wrangler,
  ['d1', 'export', 'birthday-db', '--remote', '--output', join(target, 'birthday-db.sql'), '--yes'],
  {
    cwd: root,
    stdio: 'inherit',
  },
);
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(`D1 export failed with code ${result.status}.`);

const privateDir = join(root, 'private');
for (const name of ['photos', 'content.json']) {
  const source = join(privateDir, name);
  if (existsSync(source)) cpSync(source, join(target, name), { recursive: true });
}
console.log(`Private backup saved to ${target}. Keep this folder off the public repository.`);
