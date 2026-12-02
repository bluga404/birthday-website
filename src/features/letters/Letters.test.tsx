import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Letters } from './Letters';

afterEach(cleanup);

describe('private letter', () => {
  it('opens and closes one full letter without a heart decoration', () => {
    render(
      <Letters
        letters={[
          {
            title: 'Your kindness',
            body: 'I love how you show up for people.',
            signoff: 'Love, me',
          },
        ]}
      />,
    );
    const envelope = screen.getByRole('button', { name: /Your kindness/ });
    expect(envelope).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('I love how you show up for people.')).not.toBeVisible();
    expect(screen.queryByText('♡')).not.toBeInTheDocument();

    fireEvent.click(envelope);
    expect(envelope).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('I love how you show up for people.')).toBeVisible();
    fireEvent.click(envelope);
    expect(envelope).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows a sample only in owner preview', () => {
    const { rerender } = render(<Letters letters={[]} />);
    expect(
      screen.queryByRole('heading', { name: /A letter, just for you/ }),
    ).not.toBeInTheDocument();
    rerender(<Letters letters={[]} preview />);
    expect(screen.getByRole('heading', { name: /A letter, just for you/ })).toBeInTheDocument();
    expect(screen.getByText(/Preview copy/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /A letter for you/ })).toHaveLength(1);
  });
});
