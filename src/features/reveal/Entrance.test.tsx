import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SiteStatus } from '../../lib/types';
import { Entrance } from './Entrance';

afterEach(cleanup);

const status: SiteStatus = {
  serverNow: '2026-12-06T16:00:00.000Z',
  revealAt: '2026-12-06T17:00:00.000Z',
  wishesCloseAt: '2026-12-06T15:00:00.000Z',
  revealed: false,
  wishesOpen: false,
};

describe('birthday entrance', () => {
  it('shows the countdown and accepts a slashed date for the stored digit passphrase', async () => {
    const onSignIn = vi.fn().mockResolvedValue(undefined);
    render(
      <Entrance
        role="recipient"
        status={status}
        now={Date.parse(status.serverNow)}
        authorized={false}
        busy={false}
        error={null}
        onSignIn={onSignIn}
      />,
    );

    expect(screen.getByText('Countdown')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/The day we became a couple/), {
      target: { value: '01/02/2025' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() => expect(onSignIn).toHaveBeenCalledWith('01022025'));
  });

  it('passes the owner passphrase through unchanged', async () => {
    const onSignIn = vi.fn().mockResolvedValue(undefined);
    render(
      <Entrance
        role="owner"
        status={status}
        now={Date.parse(status.serverNow)}
        authorized={false}
        busy={false}
        error={null}
        onSignIn={onSignIn}
      />,
    );

    fireEvent.change(screen.getByLabelText('Owner passphrase'), {
      target: { value: 'owner/secret' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() => expect(onSignIn).toHaveBeenCalledWith('owner/secret'));
  });
});
