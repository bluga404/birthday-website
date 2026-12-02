import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Letters } from './Letters';

afterEach(cleanup);

describe('private letters', () => {
  it('opens one full letter at a time and closes it on another tap', () => {
    render(
      <Letters
        letters={[
          {
            title: 'Your kindness',
            body: 'I love how you show up for people.',
            signoff: 'Love, me',
          },
          { title: 'A day with you', body: 'I still remember our walk.' },
          { title: 'Our next year', body: 'I hope we make more memories.' },
        ]}
      />,
    );
    const first = screen.getByRole('button', { name: /Your kindness/ });
    const second = screen.getByRole('button', { name: /A day with you/ });
    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('I love how you show up for people.')).not.toBeVisible();

    fireEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('I love how you show up for people.')).toBeVisible();
    fireEvent.click(second);
    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('I love how you show up for people.')).not.toBeVisible();
    expect(screen.getByText('I still remember our walk.')).toBeVisible();
    fireEvent.click(second);
    expect(second).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows drafts only in owner preview', () => {
    const { rerender } = render(<Letters letters={[]} />);
    expect(screen.queryByRole('heading', { name: /Three little letters/ })).not.toBeInTheDocument();
    rerender(<Letters letters={[]} preview />);
    expect(screen.getByRole('heading', { name: /Three little letters/ })).toBeInTheDocument();
    expect(screen.getByText(/Preview copy/)).toBeInTheDocument();
  });
});
