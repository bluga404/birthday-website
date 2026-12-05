import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const privateDir = join(resolve(import.meta.dirname, '..'), 'private');
const secrets = JSON.parse(readFileSync(join(privateDir, 'secrets.json'), 'utf8'));
if (typeof secrets.INVITE_TOKEN !== 'string' || !secrets.INVITE_TOKEN) {
  throw new Error('The invitation token is missing from private/secrets.json.');
}

const siteBase = 'https://little-chapters-2026.pages.dev/';
const links = [
  `Recipient site: ${siteBase}`,
  `Contributor form: ${siteBase}#/contribute?token=${encodeURIComponent(secrets.INVITE_TOKEN)}`,
  `Owner review: ${siteBase}#/owner`,
  `Owner preview: ${siteBase}#/preview`,
].join('\n');

writeFileSync(join(privateDir, 'links.txt'), `${links}\n`, { mode: 0o600 });
console.log('Private share links saved to private/links.txt.');
