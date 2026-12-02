import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const privateDir = join(root, 'private');
const photosDir = join(privateDir, 'photos');
const contentPath = join(privateDir, 'content.json');
const wrangler = join(root, 'node_modules', '.bin', 'wrangler');
const local = process.argv.includes('--local');
const partial = process.argv.includes('--partial');
const mode = local ? '--local' : '--remote';
const ids = [
  'hero-her-1',
  'hero-her-2',
  'hero-together',
  ...Array.from({ length: 12 }, (_, index) => `month-${String(index + 1).padStart(2, '0')}`),
];
const types = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

function fail(message) {
  throw new Error(message);
}

function sql(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function run(args) {
  const result = spawnSync(wrangler, args, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) fail(`Wrangler exited with code ${result.status}.`);
}

if (!existsSync(contentPath)) fail(`Create ${contentPath} from content.example.json first.`);
if (!partial && !existsSync(photosDir)) fail(`Create ${photosDir} and add the 15 portraits first.`);

const content = JSON.parse(readFileSync(contentPath, 'utf8'));
if (typeof content.heroTitle !== 'string' || !content.heroTitle.trim()) {
  fail('content.json needs a nonempty heroTitle.');
}
if (typeof content.openingNote !== 'string' || !content.openingNote.trim()) {
  fail('content.json needs a nonempty openingNote.');
}
if (
  !local &&
  (content.heroTitle.trim() === 'Write your own short headline here.' ||
    content.openingNote.trim() === 'Write your own short note here.')
) {
  fail('Replace the example headline and opening note before uploading to the live site.');
}
if (!content.photos || typeof content.photos !== 'object' || Array.isArray(content.photos)) {
  fail('content.json needs a photos object.');
}

let letters = null;
if (content.letters !== undefined) {
  if (!Array.isArray(content.letters) || content.letters.length !== 1) {
    fail('content.json needs exactly one letter.');
  }
  letters = content.letters.map((letter, index) => {
    if (!letter || typeof letter !== 'object' || Array.isArray(letter)) {
      fail(`Letter ${index + 1} must be an object.`);
    }
    if (
      typeof letter.title !== 'string' ||
      !letter.title.trim() ||
      [...letter.title.trim()].length > 100
    ) {
      fail(`Letter ${index + 1} needs a title of 1–100 characters.`);
    }
    if (typeof letter.body !== 'string' || [...letter.body.trim()].length > 5000) {
      fail(`Letter ${index + 1} body must be at most 5000 characters.`);
    }
    if (
      letter.signoff !== undefined &&
      (typeof letter.signoff !== 'string' || [...letter.signoff.trim()].length > 100)
    ) {
      fail(`Letter ${index + 1} signoff must be at most 100 characters.`);
    }
    const title = letter.title.trim();
    const body = letter.body.trim();
    const signoff = letter.signoff?.trim();
    return { title, body, ...(signoff ? { signoff } : {}) };
  });
}

let verse = null;
if (content.verse !== undefined) {
  if (!content.verse || typeof content.verse !== 'object' || Array.isArray(content.verse)) {
    fail('verse must contain a reference and text.');
  }
  if (
    typeof content.verse.reference !== 'string' ||
    !content.verse.reference.trim() ||
    [...content.verse.reference.trim()].length > 80
  ) {
    fail('verse reference must be 1–80 characters.');
  }
  if (typeof content.verse.text !== 'string' || [...content.verse.text.trim()].length > 5000) {
    fail('verse text must be at most 5000 characters.');
  }
  verse = {
    reference: content.verse.reference.trim(),
    text: content.verse.text.trim(),
  };
}

const files = existsSync(photosDir) ? readdirSync(photosDir) : [];
const uploads = ids.flatMap((id) => {
  const matches = files.filter((name) => {
    const dot = name.lastIndexOf('.');
    return name.slice(0, dot) === id && Object.hasOwn(types, name.slice(dot).toLowerCase());
  });
  if (matches.length === 0 && partial) return [];
  if (matches.length !== 1) fail(`Expected exactly one supported photo file for ${id}.`);
  const file = join(photosDir, matches[0]);
  const size = statSync(file).size;
  if (size === 0 || size > 5 * 1024 * 1024) fail(`${matches[0]} must be between 1 byte and 5 MB.`);
  const metadata = content.photos[id];
  if (!metadata || typeof metadata !== 'object') fail(`Missing content for ${id}.`);
  if (typeof metadata.altText !== 'string' || !metadata.altText.trim()) {
    fail(`Add useful altText for ${id}.`);
  }
  if (
    metadata.caption !== undefined &&
    metadata.caption !== null &&
    typeof metadata.caption !== 'string'
  ) {
    fail(`caption must be a string for ${id}.`);
  }
  const extension = matches[0].slice(matches[0].lastIndexOf('.')).toLowerCase();
  return [{ id, file, contentType: types[extension], metadata, size }];
});

if (Object.keys(content.photos).some((id) => !ids.includes(id))) {
  fail('content.json contains an unknown photo ID.');
}

console.log(`Uploading ${uploads.length} private photos to ${local ? 'local' : 'remote'} KV…`);
for (const item of uploads) {
  run(['kv', 'key', 'put', item.id, '--binding', 'PHOTOS', '--path', item.file, mode]);
  console.log(`Stored ${item.id} (${Math.ceil(item.size / 1024)} KiB).`);
}

const statements = [
  `INSERT INTO site_content (key, value, updated_at) VALUES ('hero_title', ${sql(content.heroTitle.trim())}, ${Date.now()}) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;`,
  `INSERT INTO site_content (key, value, updated_at) VALUES ('opening_note', ${sql(content.openingNote.trim())}, ${Date.now()}) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;`,
  ...uploads.map(
    ({ id, contentType, metadata }) =>
      `UPDATE photos SET caption = ${metadata.caption?.trim() ? sql(metadata.caption.trim()) : 'NULL'}, alt_text = ${sql(metadata.altText.trim())}, content_type = ${sql(contentType)} WHERE id = ${sql(id)};`,
  ),
];
if (letters) {
  if (letters[0].body) {
    statements.push(
      `INSERT INTO site_content (key, value, updated_at) VALUES ('owner_letters', ${sql(JSON.stringify(letters))}, ${Date.now()}) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;`,
    );
    console.log('The private letter is complete and will be stored in D1.');
  } else {
    statements.push("DELETE FROM site_content WHERE key = 'owner_letters';");
    console.log(
      'Letters are still drafts; private letters will be absent from the recipient site.',
    );
  }
}
if (verse) {
  if (verse.text) {
    statements.push(
      `INSERT INTO site_content (key, value, updated_at) VALUES ('verse_quote', ${sql(JSON.stringify(verse))}, ${Date.now()}) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;`,
    );
    console.log('The private scripture quote is complete and will be stored in D1.');
  } else {
    statements.push("DELETE FROM site_content WHERE key = 'verse_quote';");
  }
}
const tempDir = mkdtempSync(join(tmpdir(), 'birthday-content-'));
const sqlPath = join(tempDir, 'content.sql');
try {
  writeFileSync(sqlPath, statements.join('\n'), { mode: 0o600 });
  run(['d1', 'execute', 'birthday-db', mode, '--file', sqlPath, '--yes']);
  console.log('Opening headline, note, letter, verse, and photo metadata updated in D1.');
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
