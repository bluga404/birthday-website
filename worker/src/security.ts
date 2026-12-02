export type Role = 'recipient' | 'owner';

const encoder = new TextEncoder();
const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;

function encodeBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function decodeBase64Url(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;

  try {
    const padded = value
      .replaceAll('-', '+')
      .replaceAll('_', '/')
      .padEnd(Math.ceil(value.length / 4) * 4, '=');
    return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function secretMatches(provided: string, expected: string): Promise<boolean> {
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);

  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
}

export async function createAccessToken(
  role: Role,
  secret: string,
  now: number,
): Promise<{ token: string; expiresAt: string }> {
  const expiresAt = now + SESSION_DURATION_MS;
  const payload = encoder.encode(
    JSON.stringify({ role, exp: expiresAt, nonce: crypto.randomUUID() }),
  );
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), payload);

  return {
    token: `${encodeBase64Url(payload)}.${encodeBase64Url(new Uint8Array(signature))}`,
    expiresAt: new Date(expiresAt).toISOString(),
  };
}

export async function readAccessToken(
  request: Request,
  secret: string,
  now: number,
): Promise<Role | null> {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return null;

  const token = authorization.slice(7);
  if (token.length > 4096) return null;
  const [payloadPart, signaturePart, extra] = token.split('.');
  if (!payloadPart || !signaturePart || extra) return null;

  const payload = decodeBase64Url(payloadPart);
  const signature = decodeBase64Url(signaturePart);
  if (!payload || !signature) return null;

  const valid = await crypto.subtle.verify('HMAC', await hmacKey(secret), signature, payload);
  if (!valid) return null;

  try {
    const claims = JSON.parse(new TextDecoder().decode(payload)) as {
      role?: unknown;
      exp?: unknown;
    };
    if (
      (claims.role !== 'recipient' && claims.role !== 'owner') ||
      typeof claims.exp !== 'number'
    ) {
      return null;
    }
    if (claims.exp <= now || claims.exp > now + SESSION_DURATION_MS) return null;
    return claims.role;
  } catch {
    return null;
  }
}

export async function privateRateKey(secret: string, purpose: string, ip: string): Promise<string> {
  const signature = await crypto.subtle.sign(
    'HMAC',
    await hmacKey(secret),
    encoder.encode(`${purpose}:${ip}`),
  );
  return encodeBase64Url(new Uint8Array(signature));
}
