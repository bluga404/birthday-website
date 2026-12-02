import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getExperience, getOwnerPreview, getStatus, signIn } from '../lib/api';
import { App } from './App';
import { prefetchPrivatePhoto } from '../features/memories/photoCache';

vi.mock('../lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/api')>()),
  getStatus: vi.fn(),
  getExperience: vi.fn(),
  getOwnerPreview: vi.fn(),
  signIn: vi.fn(),
}));
vi.mock('../features/memories/Memories', () => ({
  Memories: ({ heroTitle }: { heroTitle: string }) => <h1>{heroTitle}</h1>,
}));
vi.mock('../features/feedback/ReplyForm', () => ({
  ReplyForm: () => <div>Reply preview</div>,
}));
vi.mock('../features/memories/photoCache', () => ({
  clearPrivatePhotoCache: vi.fn(),
  prefetchPrivatePhoto: vi.fn(),
}));

beforeEach(() => {
  window.location.hash = '#/preview';
  vi.mocked(getStatus).mockResolvedValue({
    serverNow: '2026-12-02T00:00:00.000Z',
    revealAt: '2026-12-06T17:00:00.000Z',
    wishesCloseAt: '2026-12-06T15:00:00.000Z',
    revealed: false,
    wishesOpen: true,
  });
  vi.mocked(signIn).mockResolvedValue({
    role: 'owner',
    token: 'owner-test',
    expiresAt: '2026-12-02T01:00:00.000Z',
  });
  vi.mocked(getOwnerPreview).mockResolvedValue({
    heroTitle: 'My private title',
    openingNote: 'A private note',
    letters: [],
    verse: null,
    photos: [],
    wishes: [],
  });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  window.location.hash = '';
});

describe('owner preview', () => {
  it('opens the birthday layout before midnight with the owner passphrase', async () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Owner passphrase'), {
      target: { value: 'owner-passphrase' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(await screen.findByRole('heading', { name: 'My private title' })).toBeInTheDocument();
    expect(screen.getByText(/Owner preview/)).toBeInTheDocument();
    expect(getOwnerPreview).toHaveBeenCalledWith('owner-test');
    expect(prefetchPrivatePhoto).toHaveBeenCalledWith('owner-test', 'hero-her-1');
    expect(prefetchPrivatePhoto).toHaveBeenCalledWith('owner-test', 'hero-her-2');
    expect(prefetchPrivatePhoto).toHaveBeenCalledWith('owner-test', 'hero-together');
    expect(getExperience).not.toHaveBeenCalled();
  });
});
