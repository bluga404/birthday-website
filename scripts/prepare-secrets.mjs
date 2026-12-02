import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const directory = join(root, 'private');
const path = join(directory, 'secrets.json');

if (existsSync(path)) throw new Error('private/secrets.json already exists; it was not changed.');

mkdirSync(directory, { recursive: true, mode: 0o700 });
const random = () => randomBytes(32).toString('base64url');
writeFileSync(
  path,
  `${JSON.stringify(
    {
      RECIPIENT_PASSPHRASE: '',
      OWNER_PASSPHRASE: random(),
      INVITE_TOKEN: random(),
      SESSION_SECRET: random(),
    },
    null,
    2,
  )}\n`,
  { mode: 0o600 },
);
console.log('Created private/secrets.json. Add her personal passphrase before deploying secrets.');
