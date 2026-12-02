import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import migration from '../worker/migrations/0001_init.sql?raw';
import { handleRequest } from '../worker/src/index';
import { CLEANUP_AT, REVEAL_AT, WISHES_CLOSE_AT } from '../worker/src/time';

const base = 'https://my-worker.bluga404.workers.dev';
const jsonHeaders = { 'Content-Type': 'application/json' };

function request(
  path: string,
  method = 'GET',
  body?: unknown,
  headers: Record<string, string> = {},
) {
  return new Request(`${base}${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : jsonHeaders) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function at(
  path: string,
  now: number,
  method = 'GET',
  body?: unknown,
  headers: Record<string, string> = {},
) {
  return handleRequest(request(path, method, body, headers), env, now);
}

async function signIn(role: 'recipient' | 'owner', now: number) {
  const passphrase = role === 'recipient' ? 'test-recipient-passphrase' : 'test-owner-passphrase';
  const response = await at('/api/auth', now, 'POST', { role, passphrase });
  expect(response.status).toBe(200);
  const result = (await response.json()) as { token: string };
  return { Authorization: `Bearer ${result.token}` };
}

beforeEach(async () => {
  await env.DB.batch(
    migration
      .split(';')
      .map((statement) => statement.trim())
      .filter(Boolean)
      .map((statement) => env.DB.prepare(statement)),
  );
  await env.DB.prepare('DELETE FROM wishes').run();
  await env.DB.prepare('DELETE FROM feedback').run();
  await env.DB.prepare('DELETE FROM rate_limits').run();
  await env.DB.prepare('DELETE FROM site_content').run();
  const stored = await env.PHOTOS.list();
  await Promise.all(stored.keys.map((item) => env.PHOTOS.delete(item.name)));
});

describe('birthday boundaries and private access', () => {
  it('closes submissions exactly at 22:00 WIB and rejects invalid invitation links', async () => {
    const invalid = await at(
      '/api/wishes',
      WISHES_CLOSE_AT - 1,
      'POST',
      { displayName: 'Friend', message: 'Happy birthday!' },
      { 'X-Invite-Token': 'wrong' },
    );
    expect(invalid.status).toBe(403);

    const accepted = await at(
      '/api/wishes',
      WISHES_CLOSE_AT - 1,
      'POST',
      { displayName: 'Friend', message: 'Happy birthday!' },
      { 'X-Invite-Token': 'test-invitation' },
    );
    expect(accepted.status).toBe(202);

    const closed = await at(
      '/api/wishes',
      WISHES_CLOSE_AT,
      'POST',
      { displayName: 'Friend', message: 'Late!' },
      { 'X-Invite-Token': 'test-invitation' },
    );
    expect(closed.status).toBe(410);
  });

  it('requires a passphrase and keeps the experience and photos locked before midnight', async () => {
    const now = REVEAL_AT - 1;
    const wrong = await at('/api/auth', now, 'POST', { role: 'recipient', passphrase: 'wrong' });
    expect(wrong.status).toBe(401);

    const anonymous = await at('/api/experience', now);
    expect(anonymous.status).toBe(401);
    const recipient = await signIn('recipient', now);
    expect((await at('/api/experience', now, 'GET', undefined, recipient)).status).toBe(423);
    expect((await at('/api/photos/hero-her-1', now, 'GET', undefined, recipient)).status).toBe(423);
    expect((await at('/api/admin/wishes', now, 'GET', undefined, recipient)).status).toBe(403);
    const owner = await signIn('owner', now);
    expect((await at('/api/admin/wishes', now, 'GET', undefined, owner)).status).toBe(200);
    expect((await at('/api/experience', now, 'GET', undefined, owner)).status).toBe(423);
    expect((await at('/api/admin/preview', now)).status).toBe(401);
    expect((await at('/api/admin/preview', now, 'GET', undefined, recipient)).status).toBe(403);
    const preview = await at('/api/admin/preview', now, 'GET', undefined, owner);
    expect(preview.status).toBe(200);
    const previewData = (await preview.json()) as {
      photos: { id: string; available: boolean }[];
    };
    expect(previewData.photos).toHaveLength(15);
    expect(previewData.photos.every((photo) => !photo.available)).toBe(true);

    await env.PHOTOS.put('hero-her-1', new Uint8Array([1, 2, 3]));
    const updatedPreview = await at('/api/admin/preview', now, 'GET', undefined, owner);
    const updatedData = (await updatedPreview.json()) as {
      photos: { id: string; available: boolean }[];
    };
    expect(updatedData.photos.find((photo) => photo.id === 'hero-her-1')?.available).toBe(true);
    expect(updatedData.photos.find((photo) => photo.id === 'month-01')?.available).toBe(false);
    expect((await at('/api/photos/hero-her-1', now, 'GET', undefined, owner)).status).toBe(200);
    expect((await at('/api/photos/hero-her-1', now, 'GET', undefined, recipient)).status).toBe(423);
    expect((await at('/api/photos/hero-her-1', REVEAL_AT, 'GET')).status).toBe(401);
    const photo = await at('/api/photos/hero-her-1', REVEAL_AT, 'GET', undefined, recipient);
    expect(photo.status).toBe(200);
    expect(photo.headers.get('Cache-Control')).toBe('private, no-store');
    expect([...new Uint8Array(await photo.arrayBuffer())]).toEqual([1, 2, 3]);
  });

  it('shows only approved wishes at midnight and lets her edit her private reply', async () => {
    const now = REVEAL_AT - 60_000;
    const submission = await at(
      '/api/wishes',
      WISHES_CLOSE_AT - 60_000,
      'POST',
      { displayName: 'Maya', message: 'Wishing you joy.' },
      { 'X-Invite-Token': 'test-invitation' },
    );
    const { id } = (await submission.json()) as { id: string };
    const owner = await signIn('owner', now);
    const recipient = await signIn('recipient', now);
    expect((await at('/api/experience', REVEAL_AT, 'GET', undefined, recipient)).status).toBe(503);
    await env.DB.prepare('INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)')
      .bind('hero_title', 'Our year together', REVEAL_AT)
      .run();
    await env.DB.prepare('INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)')
      .bind('opening_note', 'A private note', REVEAL_AT)
      .run();
    const photoRows = await env.DB.prepare('SELECT object_key FROM photos').all<{
      object_key: string;
    }>();
    await Promise.all(photoRows.results.map((row) => env.PHOTOS.put(row.object_key, 'test-photo')));
    expect((await at('/api/experience', REVEAL_AT, 'GET', undefined, recipient)).status).toBe(200);

    const approval = await at(
      `/api/admin/wishes/${id}`,
      REVEAL_AT,
      'PATCH',
      { status: 'approved' },
      owner,
    );
    expect(approval.status).toBe(200);
    const experience = await at('/api/experience', REVEAL_AT, 'GET', undefined, recipient);
    const data = (await experience.json()) as { wishes: { displayName: string }[] };
    expect(data.wishes.map((wish) => wish.displayName)).toEqual(['Maya']);
    expect(
      (await at(`/api/admin/wishes/${id}`, REVEAL_AT, 'PATCH', { status: 'rejected' }, owner))
        .status,
    ).toBe(404);

    const fields = {
      websiteThoughts: 'I love it.',
      nextYearHopes: 'More adventures.',
      dreamOrGiftWish: 'A trip.',
    };
    expect((await at('/api/feedback', REVEAL_AT, 'PUT', fields, owner)).status).toBe(403);
    expect((await at('/api/feedback', REVEAL_AT, 'PUT', fields, recipient)).status).toBe(200);
    const edited = { ...fields, websiteThoughts: 'I love it so much.' };
    expect((await at('/api/feedback', REVEAL_AT + 1, 'PUT', edited, recipient)).status).toBe(200);
    const feedback = await at('/api/feedback', REVEAL_AT + 2, 'GET', undefined, owner);
    expect(
      ((await feedback.json()) as { feedback: { websiteThoughts: string } }).feedback
        .websiteThoughts,
    ).toBe('I love it so much.');
  });

  it('keeps personal letters private until reveal and reports their readiness separately', async () => {
    const beforeMidnight = REVEAL_AT - 1;
    const owner = await signIn('owner', beforeMidnight);
    const recipient = await signIn('recipient', beforeMidnight);
    const letters = [{ title: 'Our letter', body: 'A private letter.', signoff: 'Love' }];
    const verse = { reference: 'Matius 13:18–23', text: '18 Listen to the parable.' };
    await env.DB.prepare('INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)')
      .bind('owner_letters', JSON.stringify(letters), beforeMidnight)
      .run();
    await env.DB.prepare('INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)')
      .bind('verse_quote', JSON.stringify(verse), beforeMidnight)
      .run();

    expect((await at('/api/admin/preview', beforeMidnight)).status).toBe(401);
    expect(
      (await at('/api/admin/preview', beforeMidnight, 'GET', undefined, recipient)).status,
    ).toBe(403);
    expect((await at('/api/experience', beforeMidnight, 'GET', undefined, recipient)).status).toBe(
      423,
    );
    const preview = await at('/api/admin/preview', beforeMidnight, 'GET', undefined, owner);
    const previewData = (await preview.json()) as { letters: typeof letters; verse: typeof verse };
    expect(previewData.letters).toEqual(letters);
    expect(previewData.verse).toEqual(verse);
    const readiness = await at('/api/admin/readiness', beforeMidnight, 'GET', undefined, owner);
    expect(
      (await readiness.json()) as { lettersReady: boolean; verseReady: boolean },
    ).toMatchObject({
      lettersReady: true,
      verseReady: true,
    });

    await env.DB.prepare('INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)')
      .bind('hero_title', 'Our year together', beforeMidnight)
      .run();
    await env.DB.prepare('INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)')
      .bind('opening_note', 'A private note', beforeMidnight)
      .run();
    const photoRows = await env.DB.prepare('SELECT object_key FROM photos').all<{
      object_key: string;
    }>();
    await Promise.all(photoRows.results.map((row) => env.PHOTOS.put(row.object_key, 'test-photo')));
    const opened = await at('/api/experience', REVEAL_AT, 'GET', undefined, recipient);
    expect((await opened.json()) as { letters: typeof letters; verse: typeof verse }).toMatchObject(
      {
        letters,
        verse,
      },
    );

    await env.DB.prepare('UPDATE site_content SET value = ? WHERE key = ?')
      .bind(JSON.stringify([{ ...letters[0], body: '' }]), 'owner_letters')
      .run();
    const draftPreview = await at('/api/admin/preview', beforeMidnight, 'GET', undefined, owner);
    expect(((await draftPreview.json()) as { letters: unknown[] }).letters).toEqual([]);
  });

  it('validates text and forbids unsupported origins', async () => {
    const badName = await at(
      '/api/wishes',
      WISHES_CLOSE_AT - 120_000,
      'POST',
      { displayName: ' ', message: 'Happy birthday' },
      { 'X-Invite-Token': 'test-invitation' },
    );
    expect(badName.status).toBe(400);
    const origin = await handleRequest(
      request('/api/status', 'GET', undefined, { Origin: 'https://other.example' }),
      env,
      REVEAL_AT,
    );
    expect(origin.status).toBe(403);
    const status = await at('/api/status', REVEAL_AT);
    expect(((await status.json()) as { revealed: boolean }).revealed).toBe(true);
  });

  it('requires the private headline, note, and all 15 photos for content readiness', async () => {
    const owner = await signIn('owner', REVEAL_AT - 60_000);
    const before = await at('/api/admin/readiness', REVEAL_AT - 60_000, 'GET', undefined, owner);
    expect(((await before.json()) as { ready: boolean }).ready).toBe(false);
    await env.DB.prepare('INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)')
      .bind('hero_title', 'Our year together', REVEAL_AT)
      .run();
    await env.DB.prepare('INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)')
      .bind('opening_note', 'A private note', REVEAL_AT)
      .run();
    const photoRows = await env.DB.prepare('SELECT object_key FROM photos').all<{
      object_key: string;
    }>();
    await Promise.all(photoRows.results.map((row) => env.PHOTOS.put(row.object_key, 'test-photo')));
    const after = await at('/api/admin/readiness', REVEAL_AT - 60_000, 'GET', undefined, owner);
    const readiness = (await after.json()) as {
      ready: boolean;
      heroTitleReady: boolean;
      openingNoteReady: boolean;
    };
    expect(readiness.ready).toBe(true);
    expect(readiness.heroTitleReady).toBe(true);
    expect(readiness.openingNoteReady).toBe(true);
  });

  it('keeps approved wishes while cleanup removes pending and rejected ones', async () => {
    await env.DB.prepare(
      'INSERT INTO wishes (id, display_name, message, status, submitted_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind('approved', 'A', 'One', 'approved', REVEAL_AT)
      .run();
    await env.DB.prepare(
      'INSERT INTO wishes (id, display_name, message, status, submitted_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind('pending', 'B', 'Two', 'pending', REVEAL_AT)
      .run();
    await env.DB.prepare(
      'INSERT INTO wishes (id, display_name, message, status, submitted_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind('rejected', 'C', 'Three', 'rejected', REVEAL_AT)
      .run();
    const worker = (await import('../worker/src/index')).default;
    const originalNow = Date.now;
    Date.now = () => CLEANUP_AT;
    try {
      await worker.scheduled!({} as ScheduledController, env, {} as ExecutionContext);
    } finally {
      Date.now = originalNow;
    }
    const rows = await env.DB.prepare('SELECT id FROM wishes ORDER BY id').all<{ id: string }>();
    expect(rows.results.map((row) => row.id)).toEqual(['approved']);
  });
});
