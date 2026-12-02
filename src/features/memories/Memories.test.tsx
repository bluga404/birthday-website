import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Photo } from '../../lib/types';
import { Memories } from './Memories';
import { loadPrivatePhoto, prefetchPrivatePhoto } from './photoCache';

vi.mock('./PrivatePhoto', () => ({
  PrivatePhoto: ({ label }: { label: string }) => <div>{label}</div>,
}));
vi.mock('./photoCache', () => ({
  loadPrivatePhoto: vi.fn().mockResolvedValue('blob:month'),
  prefetchPrivatePhoto: vi.fn(),
}));

afterEach(cleanup);

const photos: Photo[] = [
  {
    id: 'hero-her-1',
    placement: 'opening',
    month: null,
    order: 1,
    caption: null,
    altText: 'Her portrait',
  },
  {
    id: 'hero-her-2',
    placement: 'opening',
    month: null,
    order: 2,
    caption: null,
    altText: 'Her portrait',
  },
  {
    id: 'hero-together',
    placement: 'opening',
    month: null,
    order: 3,
    caption: null,
    altText: 'Together',
  },
  {
    id: 'month-01',
    placement: 'monthly',
    month: 1,
    order: 1,
    caption: 'Our first walk.',
    altText: 'January',
  },
  {
    id: 'month-02',
    placement: 'monthly',
    month: 2,
    order: 2,
    caption: 'A quiet afternoon.',
    altText: 'February',
  },
];

describe('monthly memories', () => {
  it('moves by button and keyboard without going past the final month', () => {
    render(
      <Memories
        photos={photos}
        heroTitle="A story for you."
        openingNote="A private note."
        token="test"
      />,
    );
    expect(screen.getByRole('heading', { name: 'January' })).toBeInTheDocument();
    expect(screen.getByText('Our first walk.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'February' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
    fireEvent.keyDown(screen.getByLabelText(/Monthly photo slider/), { key: 'ArrowLeft' });
    expect(screen.getByRole('heading', { name: 'January' })).toBeInTheDocument();
  });

  it('keeps the owner preview route while scrolling into the monthly memories', () => {
    window.location.hash = '#/preview';
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(
      <Memories
        photos={photos}
        heroTitle="A story for you."
        openingNote="A private note."
        token="test"
        preview
      />,
    );
    fireEvent.click(screen.getByRole('link', { name: /Walk through our year/ }));
    expect(window.location.hash).toBe('#/preview');
    expect(scroll).toHaveBeenCalledOnce();
  });

  it('preloads the next month after the active photo is ready', async () => {
    render(
      <Memories
        photos={photos}
        heroTitle="A story for you."
        openingNote="A private note."
        token="test"
      />,
    );
    expect(loadPrivatePhoto).toHaveBeenCalledWith('test', 'month-01');
    await waitFor(() => expect(prefetchPrivatePhoto).toHaveBeenCalledWith('test', 'month-02'));
  });
});
