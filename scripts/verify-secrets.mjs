import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const path = join(resolve(import.meta.dirname, '..'), 'private', 'secrets.json');
const secrets = JSON.parse(readFileSync(path, 'utf8'));
const names = ['RECIPIENT_PASSPHRASE', 'OWNER_PASSPHRASE', 'INVITE_TOKEN', 'SESSION_SECRET'];

if (Object.keys(secrets).sort().join(',') !== [...names].sort().join(',')) {
  throw new Error('private/secrets.json must contain exactly the four documented keys.');
}
for (const name of names) {
  if (
    typeof secrets[name] !== 'string' ||
    secrets[name].length < (name === 'RECIPIENT_PASSPHRASE' ? 8 : 32)
  ) {
    throw new Error(`${name} is missing or too short.`);
  }
}
if (new Set(names.map((name) => secrets[name])).size !== names.length) {
  throw new Error('Each secret must be different.');
}
console.log('Production secret file is complete.');
