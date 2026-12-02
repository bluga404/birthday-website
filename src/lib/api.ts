import type { Auth, Experience, Feedback, Role, SiteStatus, Wish, WishStatus } from './types';

const defaultApi = import.meta.env.DEV
  ? 'http://127.0.0.1:8787'
  : 'https://my-worker.bluga404.workers.dev';
const apiBase = (import.meta.env.VITE_API_BASE_URL || defaultApi).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
    inviteToken?: string;
  } = {},
): Promise<T> {
  const headers = new Headers();
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`);
  if (options.inviteToken) headers.set('X-Invite-Token', options.inviteToken);

  let response: Response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'The connection is resting. Please try again.');
  }

  const data = (await response.json().catch(() => null)) as
    (T & { error?: string; message?: string }) | null;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.error ?? 'REQUEST_FAILED',
      data?.message ?? 'Something went wrong. Please try again.',
    );
  }
  if (!data)
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'The response was incomplete.');
  return data;
}

export const getStatus = () => call<SiteStatus>('/api/status');

export const signIn = (role: Role, passphrase: string) =>
  call<Auth>('/api/auth', { method: 'POST', body: { role, passphrase } });

export const getExperience = (token: string) => call<Experience>('/api/experience', { token });

export const getOwnerPreview = (token: string) => call<Experience>('/api/admin/preview', { token });

export const sendWish = (inviteToken: string, displayName: string, message: string) =>
  call<{ id: string; status: 'pending' }>('/api/wishes', {
    method: 'POST',
    inviteToken,
    body: { displayName, message },
  });

export const getAdminWishes = (token: string, status: WishStatus) =>
  call<{ wishes: Wish[] }>(`/api/admin/wishes?status=${status}`, { token });

export const reviewWish = (token: string, id: string, status: 'approved' | 'rejected') =>
  call<{ id: string; status: WishStatus }>(`/api/admin/wishes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: { status },
  });

export const getReadiness = (token: string) =>
  call<{
    ready: boolean;
    heroTitleReady: boolean;
    openingNoteReady: boolean;
    lettersReady: boolean;
    verseReady: boolean;
    missingPhotos: string[];
    photoCount: number;
  }>('/api/admin/readiness', { token });

export const getFeedback = (token: string) =>
  call<{ feedback: Feedback | null }>('/api/feedback', { token });

export const saveFeedback = (token: string, feedback: Feedback) =>
  call<{ saved: boolean; updatedAt: string }>('/api/feedback', {
    method: 'PUT',
    token,
    body: feedback,
  });

export async function getPrivatePhoto(token: string, id: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(`${apiBase}/api/photos/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'The photo could not load right now.');
  }
  if (!response.ok)
    throw new ApiError(response.status, 'PHOTO_UNAVAILABLE', 'This photo is resting.');
  return response.blob();
}
