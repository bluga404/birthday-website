import { getPrivatePhoto } from '../../lib/api';

let activeToken: string | null = null;
let generation = 0;
const urls = new Map<string, string>();
const pending = new Map<string, Promise<string>>();

export function clearPrivatePhotoCache() {
  generation += 1;
  activeToken = null;
  for (const url of urls.values()) URL.revokeObjectURL(url);
  urls.clear();
  pending.clear();
}

export function loadPrivatePhoto(token: string, id: string): Promise<string> {
  if (activeToken !== token) {
    clearPrivatePhotoCache();
    activeToken = token;
  }

  const existing = urls.get(id);
  if (existing) return Promise.resolve(existing);
  const inFlight = pending.get(id);
  if (inFlight) return inFlight;

  const startedDuring = generation;
  const request = getPrivatePhoto(token, id)
    .then((blob) => {
      if (generation !== startedDuring) throw new Error('Photo session changed.');
      const url = URL.createObjectURL(blob);
      urls.set(id, url);
      return url;
    })
    .finally(() => {
      if (pending.get(id) === request) pending.delete(id);
    });
  pending.set(id, request);
  return request;
}

export function prefetchPrivatePhoto(token: string, id: string) {
  void loadPrivatePhoto(token, id).catch(() => {});
}
