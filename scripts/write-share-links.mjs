import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const privateDir = join(resolve(import.meta.dirname, '..'), 'private');
const secrets = JSON.parse(readFileSync(join(privateDir, 'secrets.json'), 'utf8'));
if (typeof secrets.INVITE_TOKEN !== 'string' || !secrets.INVITE_TOKEN) {
  throw new Error('The invitation token is missing from private/secrets.json.');
}

const recipientBase = 'https://little-chapters-2026.pages.dev/';
const contributorBase = 'https://bluga404.github.io/birthday-website/';
const links = [
  `Recipient site: ${recipientBase}`,
  `Contributor form: ${contributorBase}#/contribute?token=${encodeURIComponent(secrets.INVITE_TOKEN)}`,
  `Owner review: ${contributorBase}#/owner`,
  `Owner preview: ${contributorBase}#/preview`,
].join('\n');

writeFileSync(join(privateDir, 'links.txt'), `${links}\n`, { mode: 0o600 });
console.log('Private share links saved to private/links.txt.');
