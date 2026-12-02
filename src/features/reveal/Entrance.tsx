import { useState, type FormEvent } from 'react';
import type { Role, SiteStatus } from '../../lib/types';
import { Countdown } from './Countdown';

type Props = {
  role: Role;
  status: SiteStatus | null;
  now: number;
  authorized: boolean;
  busy: boolean;
  error: string | null;
  onSignIn: (passphrase: string) => Promise<void>;
};

export function Entrance({ role, status, now, authorized, busy, error, onSignIn }: Props) {
  const [passphrase, setPassphrase] = useState('');
  const isOwner = role === 'owner';
  const revealed = status?.revealed ?? false;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passphrase) return;
    const entered = passphrase.trim();
    const secret =
      !isOwner && /^\d{2}\/\d{2}\/\d{4}$/.test(entered) ? entered.replaceAll('/', '') : passphrase;
    await onSignIn(secret);
    setPassphrase('');
  }

  return (
    <main className="entrance page-shell">
      <div className="entrance__halo entrance__halo--one" aria-hidden="true" />
      <div className="entrance__halo entrance__halo--two" aria-hidden="true" />
      <div className="entrance__content">
        <p className="eyebrow">
          {isOwner ? 'A PRIVATE DESK' : 'DECEMBER SEVENTH · A STORY FOR YOU'}
        </p>
        <h1>
          {isOwner
            ? 'Welcome back.'
            : revealed
              ? 'A day made for you.'
              : 'Something lovely is on its way.'}
        </h1>
        <p className="entrance__intro">
          {isOwner
            ? 'Review the messages waiting for her.'
            : revealed
              ? 'A little place to hold the memories and people who love you.'
              : 'Countdown'}
        </p>

        {!isOwner && !revealed && status && (
          <Countdown now={now} target={Date.parse(status.revealAt)} />
        )}

        {authorized ? (
          <div className="entrance__ready" role="status">
            <span className="entrance__ready-mark" aria-hidden="true">
              ✓
            </span>
            You are in. The story will open when the countdown ends.
          </div>
        ) : (
          <form className="entrance__form" onSubmit={submit}>
            <label htmlFor="passphrase">
              {isOwner ? 'Owner passphrase' : 'The day we became a couple (DD/MM/YYYY)'}
            </label>
            <div className="entrance__form-row">
              <input
                id="passphrase"
                type="password"
                autoComplete="off"
                value={passphrase}
                onChange={(event) => setPassphrase(event.target.value)}
                required
                maxLength={500}
                placeholder={isOwner ? 'Enter your passphrase' : 'DD/MM/YYYY'}
              />
              <button type="submit" disabled={busy}>
                {busy ? 'Opening…' : 'Open'}
              </button>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </form>
        )}
        <p className="entrance__footnote">A private little gift, made with love.</p>
      </div>
      {isOwner && (
        <a className="subtle-link entrance__link" href="#/">
          Back to the entrance
        </a>
      )}
    </main>
  );
}
