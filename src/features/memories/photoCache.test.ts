import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPrivatePhoto } from '../../lib/api';
import { clearPrivatePhotoCache, loadPrivatePhoto } from './photoCache';

vi.mock('../../lib/api', () => ({ getPrivatePhoto: vi.fn() }));

beforeEach(() => {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: vi.fn(() => 'blob:private-photo'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  clearPrivatePhotoCache();
  vi.resetAllMocks();
});

describe('private photo cache', () => {
  it('shares one fetch and reuses the result until the session is cleared', async () => {
    vi.mocked(getPrivatePhoto).mockResolvedValue(new Blob(['photo']));
    const first = loadPrivatePhoto('owner-session', 'month-01');
    const second = loadPrivatePhoto('owner-session', 'month-01');
    expect(getPrivatePhoto).toHaveBeenCalledTimes(1);
    expect(await first).toBe('blob:private-photo');
    expect(await second).toBe('blob:private-photo');
    expect(await loadPrivatePhoto('owner-session', 'month-01')).toBe('blob:private-photo');
    expect(getPrivatePhoto).toHaveBeenCalledTimes(1);

    clearPrivatePhotoCache();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:private-photo');
    await loadPrivatePhoto('another-session', 'month-01');
    expect(getPrivatePhoto).toHaveBeenCalledTimes(2);
  });

  it('discards a fetch that completes after the page is locked', async () => {
    let resolvePhoto!: (blob: Blob) => void;
    vi.mocked(getPrivatePhoto).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePhoto = resolve;
        }),
    );
    const loading = loadPrivatePhoto('owner-session', 'month-01');
    clearPrivatePhotoCache();
    resolvePhoto(new Blob(['photo']));
    await expect(loading).rejects.toThrow('Photo session changed.');
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
});
