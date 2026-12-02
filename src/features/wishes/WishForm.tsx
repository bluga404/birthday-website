import { useState, type FormEvent } from 'react';
import { ApiError, sendWish } from '../../lib/api';
import type { SiteStatus } from '../../lib/types';
import { formatDateTime } from '../../lib/time';

type Props = { inviteToken: string | null; status: SiteStatus | null };

export function WishForm({ inviteToken, status }: Props) {
  const [displayName, setDisplayName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inviteToken) return;
    setBusy(true);
    setError(null);
    try {
      await sendWish(inviteToken, displayName, message);
      setSent(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const closed = status ? !status.wishesOpen : false;

  return (
    <main className="wish-page page-shell">
      <div className="wish-page__card">
        <a className="subtle-link" href="#/">
          ← Birthday entrance
        </a>
        <p className="eyebrow">A SMALL NOTE/WISH/MESSAGE FOR NAOMI ^^</p>
        <h1>Help me make her birthday a little brighter.</h1>
        <p className="wish-page__intro">
          A few words from you will become part of a private birthday keepsake.
        </p>
        {sent ? (
          <div className="success-card" role="status">
            <span aria-hidden="true">✳</span>
            <h2>Your wish is on its way.</h2>
            <p>Thank you for being part of this little surprise.</p>
          </div>
        ) : closed ? (
          <div className="quiet-card" role="status">
            <h2>The wish book has closed.</h2>
            <p>Thank you for wanting to celebrate her with us.</p>
          </div>
        ) : !inviteToken ? (
          <div className="quiet-card" role="alert">
            <h2>This invitation link is incomplete.</h2>
            <p>Please use the full link I sent you.</p>
          </div>
        ) : (
          <form className="stacked-form" onSubmit={submit}>
            <label htmlFor="wish-name">What should we call you?</label>
            <input
              id="wish-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              maxLength={60}
              required
              placeholder="Your name or nickname"
            />
            <label htmlFor="wish-message">Your wish</label>
            <textarea
              id="wish-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={1500}
              required
              rows={7}
              placeholder="Write in your own words…"
            />
            <p className="form-hint">Write your wish in any language you like.</p>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy}>
              {busy ? 'Sending…' : 'Send your wish'}
            </button>
          </form>
        )}
        {status && (
          <p className="wish-page__deadline">
            Submissions close {formatDateTime(status.wishesCloseAt)}.
          </p>
        )}
      </div>
    </main>
  );
}
