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
  [
    'd1',
    'export',
    'birthday-db',
    '--remote',
    '--output',
    join(target, 'birthday-db.sql'),
    '--skip-confirmation',
  ],
  {
    cwd: root,
    stdio: ['inherit', 'pipe', 'pipe'],
  },
);
if (result.error) throw result.error;
if (result.status !== 0) {
  const output = `${result.stdout.toString()}\n${result.stderr.toString()}`.replace(
    /https:\/\/\S+/g,
    '[redacted download URL]',
  );
  console.error(output);
  throw new Error(`D1 export failed with code ${result.status}.`);
}

const privateDir = join(root, 'private');
for (const name of ['photos', 'content.json']) {
  const source = join(privateDir, name);
  if (existsSync(source)) cpSync(source, join(target, name), { recursive: true });
}
console.log(`Private backup saved to ${target}. Keep this folder off the public repository.`);
