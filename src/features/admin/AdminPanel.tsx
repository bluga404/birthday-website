import { useCallback, useEffect, useState } from 'react';
import { ApiError, getAdminWishes, getFeedback, getReadiness, reviewWish } from '../../lib/api';
import type { Feedback, Wish, WishStatus } from '../../lib/types';

type Readiness = {
  ready: boolean;
  heroTitleReady: boolean;
  openingNoteReady: boolean;
  lettersReady: boolean;
  verseReady: boolean;
  missingPhotos: string[];
  photoCount: number;
};
type Props = { token: string; revealed: boolean; onLock: () => void };

export function AdminPanel({ token, revealed, onLock }: Props) {
  const [tab, setTab] = useState<WishStatus>('pending');
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, ready] = await Promise.all([getAdminWishes(token, tab), getReadiness(token)]);
      setWishes(list.wishes);
      setReadiness(ready);
      if (revealed) setFeedback((await getFeedback(token)).feedback);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'The review desk could not load.');
    } finally {
      setLoading(false);
    }
  }, [token, tab, revealed]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function review(id: string, status: 'approved' | 'rejected') {
    setBusyId(id);
    setError(null);
    try {
      await reviewWish(token, id, status);
      await refresh();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'That wish could not be updated.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="admin page-shell">
      <header className="admin__header">
        <div>
          <p className="eyebrow">PRIVATE OWNER DESK</p>
          <h1>Wish review</h1>
        </div>
        <div className="admin__header-actions">
          <a className="subtle-link" href="#/preview">
            Preview birthday site
          </a>
          <button type="button" className="button-quiet" onClick={onLock}>
            Lock
          </button>
        </div>
      </header>
      <div className="admin__summary">
        <div>
          <span>Content ready</span>
          <strong>{readiness?.ready ? 'Yes' : 'Not yet'}</strong>
        </div>
        <div>
          <span>Opening headline</span>
          <strong>{readiness?.heroTitleReady ? 'Ready' : 'Missing'}</strong>
        </div>
        <div>
          <span>Opening note</span>
          <strong>{readiness?.openingNoteReady ? 'Ready' : 'Missing'}</strong>
        </div>
        <div>
          <span>Photos stored</span>
          <strong>
            {readiness
              ? `${readiness.photoCount - readiness.missingPhotos.length} / ${readiness.photoCount}`
              : '—'}
          </strong>
        </div>
        <div>
          <span>Your letter</span>
          <strong>{readiness?.lettersReady ? 'Ready' : 'Draft'}</strong>
        </div>
        <div>
          <span>Verse</span>
          <strong>{readiness?.verseReady ? 'Ready' : 'Missing'}</strong>
        </div>
      </div>
      {readiness && readiness.missingPhotos.length > 0 && (
        <p className="admin__missing">Missing: {readiness.missingPhotos.join(', ')}</p>
      )}
      {readiness && !readiness.lettersReady && (
        <p className="admin__missing">
          Your letter is still a draft. The rest of the birthday story can open without it.
        </p>
      )}
      <div className="admin__tabs" role="tablist" aria-label="Wish status">
        {(['pending', 'approved', 'rejected'] as const).map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={tab === status}
            className={tab === status ? 'is-active' : ''}
            onClick={() => setTab(status)}
          >
            {status}
          </button>
        ))}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p role="status">Loading wishes…</p>
      ) : wishes.length === 0 ? (
        <div className="quiet-card">
          <p>No {tab} wishes right now.</p>
        </div>
      ) : (
        <div className="admin__list">
          {wishes.map((wish) => (
            <article className="admin-wish" key={wish.id}>
              <div className="admin-wish__meta">
                <strong>{wish.displayName}</strong>
                <time dateTime={wish.submittedAt}>
                  {new Date(wish.submittedAt).toLocaleString('en', {
                    timeZone: 'Asia/Jakarta',
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </time>
              </div>
              <p>{wish.message}</p>
              {tab === 'pending' && (
                <div className="admin-wish__actions">
                  <button
                    type="button"
                    disabled={busyId === wish.id}
                    onClick={() => review(wish.id, 'approved')}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="button-quiet"
                    disabled={busyId === wish.id}
                    onClick={() => review(wish.id, 'rejected')}
                  >
                    Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      {revealed && feedback && (
        <section className="admin__feedback" aria-labelledby="owner-feedback-title">
          <p className="eyebrow">HER PRIVATE REPLY</p>
          <h2 id="owner-feedback-title">What she wrote back</h2>
          <h3>About this website</h3>
          <p>{feedback.websiteThoughts}</p>
          <h3>Her hopes for next year</h3>
          <p>{feedback.nextYearHopes}</p>
          <h3>A dream or gift</h3>
          <p>{feedback.dreamOrGiftWish}</p>
        </section>
      )}
    </main>
  );
}
