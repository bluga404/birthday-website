import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Wish } from '../../lib/types';
import { WishCards } from './WishCards';

afterEach(cleanup);

const longMessage = 'A meaningful birthday thought. '.repeat(50);
const wishes: Wish[] = [
  { id: 'one', displayName: 'First friend', message: 'First wish.', submittedAt: '' },
  { id: 'two', displayName: 'Second friend', message: longMessage, submittedAt: '' },
  { id: 'three', displayName: 'Third friend', message: 'Third wish.', submittedAt: '' },
];

describe('birthday wish slider', () => {
  it('shows one complete wish at a time and navigates by buttons and keyboard', () => {
    render(<WishCards wishes={wishes} />);
    expect(screen.getByText('First wish.')).toBeInTheDocument();
    expect(screen.queryByText(/A meaningful birthday thought/)).not.toBeInTheDocument();
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous wish' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Next wish' }));
    expect(document.querySelector('.wish-card__message')?.textContent).toBe(longMessage);
    expect(screen.queryByText('First wish.')).not.toBeInTheDocument();
    expect(screen.getByText('2 of 3')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('region', { name: 'Birthday wishes' }), {
      key: 'ArrowRight',
    });
    expect(screen.getByText('Third wish.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next wish' })).toBeDisabled();
  });

  it('responds to horizontal swipes without treating vertical scrolling as navigation', () => {
    render(<WishCards wishes={wishes} />);
    const slider = screen.getByRole('region', { name: 'Birthday wishes' });
    fireEvent.touchStart(slider, { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(slider, { changedTouches: [{ clientX: 190, clientY: 180 }] });
    expect(screen.getByText('1 of 3')).toBeInTheDocument();

    fireEvent.touchStart(slider, { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(slider, { changedTouches: [{ clientX: 100, clientY: 105 }] });
    expect(screen.getByText('2 of 3')).toBeInTheDocument();
  });
});
