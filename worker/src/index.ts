import {
  createAccessToken,
  privateRateKey,
  readAccessToken,
  secretMatches,
  type Role,
} from './security';
import {
  CLEANUP_AT,
  hasRevealed,
  REVEAL_AT,
  shouldCleanUp,
  WISHES_CLOSE_AT,
  wishesAreOpen,
} from './time';

type WishStatus = 'pending' | 'approved' | 'rejected';

type WishRow = {
  id: string;
  display_name: string;
  message: string;
  status: WishStatus;
  submitted_at: number;
  reviewed_at: number | null;
};

type PhotoRow = {
  id: string;
  placement: 'opening' | 'monthly';
  month: number | null;
  display_order: number;
  object_key: string;
  caption: string | null;
  alt_text: string;
  content_type: string;
};

type FeedbackRow = {
  website_thoughts: string;
  next_year_hopes: string;
  dream_or_gift_wish: string;
  created_at: number;
  updated_at: number;
};

class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function cleanText(value: unknown, maxLength: number, label: string): string {
  if (typeof value !== 'string') throw new ApiError(400, 'INVALID_INPUT', `${label} is required.`);
  const cleaned = value.trim();
  if (!cleaned || [...cleaned].length > maxLength) {
    throw new ApiError(400, 'INVALID_INPUT', `${label} must be 1–${maxLength} characters.`);
  }
  return cleaned;
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send JSON data.');
  }

  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, 'INVALID_INPUT', 'A request body is required.');

  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 40_000) {
      await reader.cancel();
      throw new ApiError(413, 'BODY_TOO_LARGE', 'The message is too long.');
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      throw new Error('Not an object');
    return parsed as Record<string, unknown>;
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Send a valid JSON object.');
  }
}

function corsHeaders(origin: string, env: Env): HeadersInit {
  const allowed = env.ALLOWED_ORIGINS.split(',').map((value) => value.trim());
  if (!allowed.includes(origin)) return {};

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Invite-Token',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

function withCors(response: Response, origin: string | null, env: Env): Response {
  if (!origin) return response;
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders(origin, env))) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function requireRole(
  request: Request,
  env: Env,
  now: number,
  allowed: Role[],
): Promise<Role> {
  const role = await readAccessToken(request, env.SESSION_SECRET, now);
  if (!role) throw new ApiError(401, 'AUTH_REQUIRED', 'Enter your passphrase to continue.');
  if (!allowed.includes(role)) throw new ApiError(403, 'FORBIDDEN', 'This page is private.');
  return role;
}

function requireReveal(now: number): void {
  if (!hasRevealed(now))
    throw new ApiError(423, 'NOT_YET', 'The birthday story opens at midnight WIB.');
}

async function applyRateLimit(
  env: Env,
  request: Request,
  now: number,
  purpose: string,
  limit: number,
  windowMs: number,
): Promise<void> {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  const key = await privateRateKey(env.SESSION_SECRET, purpose, ip);
  const bucket = Math.floor(now / windowMs) * windowMs;

  await env.DB.prepare(
    `INSERT INTO rate_limits (key, window_start, attempts) VALUES (?, ?, 1)
     ON CONFLICT(key) DO UPDATE SET
       attempts = CASE WHEN rate_limits.window_start = excluded.window_start
         THEN rate_limits.attempts + 1 ELSE 1 END,
       window_start = excluded.window_start`,
  )
    .bind(key, bucket)
    .run();

  const result = await env.DB.prepare('SELECT attempts FROM rate_limits WHERE key = ?')
    .bind(key)
    .first<{ attempts: number }>();
  if ((result?.attempts ?? 0) > limit)
    throw new ApiError(429, 'RATE_LIMITED', 'Please wait and try again.');
}

function publicWish(row: WishRow) {
  return {
    id: row.id,
    displayName: row.display_name,
    message: row.message,
    submittedAt: new Date(row.submitted_at).toISOString(),
  };
}

type OwnerLetter = { title: string; body: string; signoff?: string };
type VerseQuote = { reference: string; text: string };

function privateVerse(value: string | undefined): VerseQuote | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !('reference' in parsed) ||
      !('text' in parsed) ||
      typeof parsed.reference !== 'string' ||
      !parsed.reference.trim() ||
      typeof parsed.text !== 'string' ||
      !parsed.text.trim()
    )
      return null;
    return { reference: parsed.reference, text: parsed.text };
  } catch {
    return null;
  }
}

function privateLetters(value: string | undefined): OwnerLetter[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length !== 1) return [];
    if (
      !parsed.every(
        (letter) =>
          letter &&
          typeof letter === 'object' &&
          typeof letter.title === 'string' &&
          letter.title.trim() &&
          typeof letter.body === 'string' &&
          letter.body.trim() &&
          (letter.signoff === undefined || typeof letter.signoff === 'string'),
      )
    )
      return [];
    return parsed as OwnerLetter[];
  } catch {
    return [];
  }
}

async function route(request: Request, env: Env, now: number): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  if (request.method === 'GET' && path === '/api/status') {
    return json({
      serverNow: new Date(now).toISOString(),
      revealAt: new Date(REVEAL_AT).toISOString(),
      wishesCloseAt: new Date(WISHES_CLOSE_AT).toISOString(),
      revealed: hasRevealed(now),
      wishesOpen: wishesAreOpen(now),
    });
  }

  if (request.method === 'POST' && path === '/api/auth') {
    await applyRateLimit(env, request, now, 'auth', 12, 15 * 60 * 1000);
    const body = await readJson(request);
    if (body.role !== 'recipient' && body.role !== 'owner') {
      throw new ApiError(400, 'INVALID_ROLE', 'Choose a valid entrance.');
    }
    if (typeof body.passphrase !== 'string' || body.passphrase.length > 500) {
      throw new ApiError(400, 'INVALID_INPUT', 'Enter a passphrase.');
    }

    const expected = body.role === 'recipient' ? env.RECIPIENT_PASSPHRASE : env.OWNER_PASSPHRASE;
    if (!(await secretMatches(body.passphrase, expected))) {
      throw new ApiError(401, 'INVALID_PASSPHRASE', 'That passphrase did not match.');
    }

    return json({
      role: body.role,
      ...(await createAccessToken(body.role, env.SESSION_SECRET, now)),
    });
  }

  if (request.method === 'POST' && path === '/api/wishes') {
    if (!wishesAreOpen(now)) throw new ApiError(410, 'WISHES_CLOSED', 'The wish book has closed.');
    const inviteToken = request.headers.get('X-Invite-Token') ?? '';
    if (!(await secretMatches(inviteToken, env.INVITE_TOKEN))) {
      throw new ApiError(403, 'INVITE_REQUIRED', 'This invitation link is not valid.');
    }
    await applyRateLimit(env, request, now, 'wish', 30, 60 * 60 * 1000);
    const body = await readJson(request);
    const displayName = cleanText(body.displayName, 60, 'Your name');
    const message = cleanText(body.message, 1500, 'Your wish');
    const id = crypto.randomUUID();

    await env.DB.prepare(
      'INSERT INTO wishes (id, display_name, message, status, submitted_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(id, displayName, message, 'pending', now)
      .run();
    return json({ id, status: 'pending' }, 202);
  }

  if (request.method === 'GET' && path === '/api/experience') {
    await requireRole(request, env, now, ['recipient', 'owner']);
    requireReveal(now);

    const [copyResult, photoResult, wishResult, stored] = await Promise.all([
      env.DB.prepare('SELECT key, value FROM site_content WHERE key IN (?, ?, ?, ?)')
        .bind('hero_title', 'opening_note', 'owner_letters', 'verse_quote')
        .all<{ key: string; value: string }>(),
      env.DB.prepare('SELECT * FROM photos ORDER BY placement, display_order').all<PhotoRow>(),
      env.DB.prepare(
        "SELECT * FROM wishes WHERE status = 'approved' ORDER BY submitted_at, id",
      ).all<WishRow>(),
      env.PHOTOS.list({ limit: 1000 }),
    ]);

    const copy = new Map(copyResult.results.map((item) => [item.key, item.value]));
    const storedKeys = new Set(stored.keys.map((item) => item.name));
    if (
      !copy.get('hero_title')?.trim() ||
      !copy.get('opening_note')?.trim() ||
      photoResult.results.length !== 15 ||
      photoResult.results.some((photo) => !storedKeys.has(photo.object_key))
    ) {
      throw new ApiError(503, 'CONTENT_NOT_READY', 'The birthday story is still being prepared.');
    }
    return json({
      heroTitle: copy.get('hero_title') ?? '',
      openingNote: copy.get('opening_note') ?? '',
      letters: privateLetters(copy.get('owner_letters')),
      verse: privateVerse(copy.get('verse_quote')),
      photos: photoResult.results.map((photo) => ({
        id: photo.id,
        placement: photo.placement,
        month: photo.month,
        order: photo.display_order,
        caption: photo.caption,
        altText: photo.alt_text,
      })),
      wishes: wishResult.results.map(publicWish),
    });
  }

  if (request.method === 'GET' && path === '/api/admin/preview') {
    await requireRole(request, env, now, ['owner']);
    const [copyResult, photoResult, wishResult, stored] = await Promise.all([
      env.DB.prepare('SELECT key, value FROM site_content WHERE key IN (?, ?, ?, ?)')
        .bind('hero_title', 'opening_note', 'owner_letters', 'verse_quote')
        .all<{ key: string; value: string }>(),
      env.DB.prepare('SELECT * FROM photos ORDER BY placement, display_order').all<PhotoRow>(),
      env.DB.prepare(
        "SELECT * FROM wishes WHERE status = 'approved' ORDER BY submitted_at, id",
      ).all<WishRow>(),
      env.PHOTOS.list({ limit: 1000 }),
    ]);
    const copy = new Map(copyResult.results.map((item) => [item.key, item.value]));
    const storedKeys = new Set(stored.keys.map((item) => item.name));
    return json({
      heroTitle: copy.get('hero_title') ?? '',
      openingNote: copy.get('opening_note') ?? '',
      letters: privateLetters(copy.get('owner_letters')),
      verse: privateVerse(copy.get('verse_quote')),
      photos: photoResult.results.map((photo) => ({
        id: photo.id,
        placement: photo.placement,
        month: photo.month,
        order: photo.display_order,
        caption: photo.caption,
        altText: photo.alt_text,
        available: storedKeys.has(photo.object_key),
      })),
      wishes: wishResult.results.map(publicWish),
    });
  }

  if (request.method === 'GET' && path.startsWith('/api/photos/')) {
    const role = await requireRole(request, env, now, ['recipient', 'owner']);
    if (role === 'recipient') requireReveal(now);
    const id = path.slice('/api/photos/'.length);
    if (!/^[a-z0-9-]+$/.test(id)) throw new ApiError(404, 'NOT_FOUND', 'Photo not found.');
    const photo = await env.DB.prepare('SELECT * FROM photos WHERE id = ?')
      .bind(id)
      .first<PhotoRow>();
    if (!photo) throw new ApiError(404, 'NOT_FOUND', 'Photo not found.');
    const image = await env.PHOTOS.get(photo.object_key, 'stream');
    if (!image) throw new ApiError(404, 'PHOTO_MISSING', 'This photo is not available yet.');
    return new Response(image, {
      headers: {
        'Content-Type': photo.content_type,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (request.method === 'GET' && path === '/api/admin/wishes') {
    await requireRole(request, env, now, ['owner']);
    const status = url.searchParams.get('status') ?? 'pending';
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'Choose a valid review list.');
    }
    const result = await env.DB.prepare(
      'SELECT * FROM wishes WHERE status = ? ORDER BY submitted_at DESC',
    )
      .bind(status)
      .all<WishRow>();
    return json({
      wishes: result.results.map((wish) => ({ ...publicWish(wish), status: wish.status })),
    });
  }

  if (request.method === 'PATCH' && /^\/api\/admin\/wishes\/[a-f0-9-]+$/.test(path)) {
    await requireRole(request, env, now, ['owner']);
    const body = await readJson(request);
    if (body.status !== 'approved' && body.status !== 'rejected') {
      throw new ApiError(400, 'INVALID_STATUS', 'Choose approve or reject.');
    }
    const id = path.slice('/api/admin/wishes/'.length);
    const result = await env.DB.prepare(
      "UPDATE wishes SET status = ?, reviewed_at = ? WHERE id = ? AND status = 'pending'",
    )
      .bind(body.status, now, id)
      .run();
    if (!result.meta.changes) throw new ApiError(404, 'NOT_FOUND', 'Pending wish not found.');
    return json({ id, status: body.status });
  }

  if (request.method === 'GET' && path === '/api/admin/readiness') {
    await requireRole(request, env, now, ['owner']);
    const [copyResult, photos, stored] = await Promise.all([
      env.DB.prepare('SELECT key, value FROM site_content WHERE key IN (?, ?, ?, ?)')
        .bind('hero_title', 'opening_note', 'owner_letters', 'verse_quote')
        .all<{ key: string; value: string }>(),
      env.DB.prepare(
        'SELECT id, object_key, caption FROM photos ORDER BY display_order',
      ).all<PhotoRow>(),
      env.PHOTOS.list({ limit: 1000 }),
    ]);
    const storedKeys = new Set(stored.keys.map((item) => item.name));
    const copy = new Map(copyResult.results.map((item) => [item.key, item.value]));
    const heroTitleReady = Boolean(copy.get('hero_title')?.trim());
    const openingNoteReady = Boolean(copy.get('opening_note')?.trim());
    const lettersReady = privateLetters(copy.get('owner_letters')).length === 1;
    const verseReady = privateVerse(copy.get('verse_quote')) !== null;
    const missingPhotos = photos.results
      .filter((photo) => !storedKeys.has(photo.object_key))
      .map((photo) => photo.id);
    return json({
      ready:
        heroTitleReady &&
        openingNoteReady &&
        missingPhotos.length === 0 &&
        photos.results.length === 15,
      heroTitleReady,
      openingNoteReady,
      lettersReady,
      verseReady,
      missingPhotos,
      photoCount: photos.results.length,
    });
  }

  if (request.method === 'GET' && path === '/api/feedback') {
    await requireRole(request, env, now, ['recipient', 'owner']);
    requireReveal(now);
    const feedback = await env.DB.prepare(
      'SELECT * FROM feedback WHERE id = 1',
    ).first<FeedbackRow>();
    return json({
      feedback: feedback
        ? {
            websiteThoughts: feedback.website_thoughts,
            nextYearHopes: feedback.next_year_hopes,
            dreamOrGiftWish: feedback.dream_or_gift_wish,
            updatedAt: new Date(feedback.updated_at).toISOString(),
          }
        : null,
    });
  }

  if (request.method === 'PUT' && path === '/api/feedback') {
    await requireRole(request, env, now, ['recipient']);
    requireReveal(now);
    const body = await readJson(request);
    const websiteThoughts = cleanText(body.websiteThoughts, 3000, 'Your thoughts');
    const nextYearHopes = cleanText(body.nextYearHopes, 3000, 'Your hopes');
    const dreamOrGiftWish = cleanText(body.dreamOrGiftWish, 3000, 'Your dream');
    await env.DB.prepare(
      `INSERT INTO feedback
       (id, website_thoughts, next_year_hopes, dream_or_gift_wish, created_at, updated_at)
       VALUES (1, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         website_thoughts = excluded.website_thoughts,
         next_year_hopes = excluded.next_year_hopes,
         dream_or_gift_wish = excluded.dream_or_gift_wish,
         updated_at = excluded.updated_at`,
    )
      .bind(websiteThoughts, nextYearHopes, dreamOrGiftWish, now, now)
      .run();
    return json({ saved: true, updatedAt: new Date(now).toISOString() });
  }

  return json({ error: 'NOT_FOUND', message: 'This page does not exist.' }, 404);
}

export async function handleRequest(request: Request, env: Env, now: number): Promise<Response> {
  const origin = request.headers.get('origin');
  if (
    origin &&
    !env.ALLOWED_ORIGINS.split(',')
      .map((value) => value.trim())
      .includes(origin)
  ) {
    return json({ error: 'FORBIDDEN', message: 'This origin is not allowed.' }, 403);
  }
  if (request.method === 'OPTIONS') {
    return withCors(new Response(null, { status: 204 }), origin, env);
  }

  try {
    return withCors(await route(request, env, now), origin, env);
  } catch (error) {
    if (error instanceof ApiError) {
      return withCors(
        json({ error: error.code, message: error.message }, error.status),
        origin,
        env,
      );
    }
    console.error(JSON.stringify({ event: 'request_failed', path: new URL(request.url).pathname }));
    return withCors(
      json({ error: 'SERVER_ERROR', message: 'Please try again shortly.' }, 500),
      origin,
      env,
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, env, Date.now());
  },

  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    const now = Date.now();
    if (!shouldCleanUp(now)) return;
    await env.DB.prepare("DELETE FROM wishes WHERE status IN ('pending', 'rejected')").run();
    await env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?')
      .bind(now - 2 * 24 * 60 * 60 * 1000)
      .run();
    console.log(
      JSON.stringify({ event: 'retention_cleanup', cutoff: new Date(CLEANUP_AT).toISOString() }),
    );
  },
} satisfies ExportedHandler<Env>;
