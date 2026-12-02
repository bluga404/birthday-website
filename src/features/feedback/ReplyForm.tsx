import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, getFeedback, saveFeedback } from '../../lib/api';
import type { Feedback } from '../../lib/types';

const empty: Feedback = { websiteThoughts: '', nextYearHopes: '', dreamOrGiftWish: '' };

type Props = { token: string; preview?: boolean };

export function ReplyForm({ token, preview = false }: Props) {
  const [draft, setDraft] = useState<Feedback>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (preview) {
      setLoading(false);
      return;
    }
    let active = true;
    getFeedback(token)
      .then(({ feedback }) => {
        if (active && feedback) setDraft(feedback);
      })
      .catch((cause) => {
        if (active)
          setError(cause instanceof ApiError ? cause.message : 'Your note could not load.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, preview]);

  function setField(key: keyof Feedback, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview) return;
    setSaving(true);
    setError(null);
    try {
      const result = await saveFeedback(token, draft);
      setDraft((current) => ({ ...current, updatedAt: result.updatedAt }));
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Your note could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="reply section-shell" id="reply" aria-labelledby="reply-title">
      <div className="reply__intro">
        <p className="eyebrow">A PAGE BACK TO ME</p>
        <h2 id="reply-title">If you feel like writing back…</h2>
        <p>
          There is no rush. You can come back, write freely, and change your answers whenever you
          want.
        </p>
      </div>
      <div className="reply__panel">
        {preview && (
          <p className="form-hint">Preview only. Her note will be private and editable.</p>
        )}
        {loading ? (
          <p role="status">Opening your note…</p>
        ) : (
          <form className="stacked-form" onSubmit={submit}>
            <label htmlFor="reply-thoughts">What did you think of this little website?</label>
            <textarea
              id="reply-thoughts"
              value={draft.websiteThoughts}
              onChange={(event) => setField('websiteThoughts', event.target.value)}
              maxLength={3000}
              readOnly={preview}
              required
              rows={4}
              placeholder="Tell me what stayed with you…"
            />
            <label htmlFor="reply-hopes">What are you wishing for in the year ahead?</label>
            <textarea
              id="reply-hopes"
              value={draft.nextYearHopes}
              onChange={(event) => setField('nextYearHopes', event.target.value)}
              maxLength={3000}
              readOnly={preview}
              required
              rows={4}
              placeholder="Big things, tiny things, anything at all…"
            />
            <label htmlFor="reply-dream">Is there a dream or gift you would love next year?</label>
            <textarea
              id="reply-dream"
              value={draft.dreamOrGiftWish}
              onChange={(event) => setField('dreamOrGiftWish', event.target.value)}
              maxLength={3000}
              readOnly={preview}
              required
              rows={4}
              placeholder="I might start saving now…"
            />
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {saved && (
              <p className="form-success" role="status">
                Your note is safely saved. You can edit it later.
              </p>
            )}
            <button type="submit" disabled={saving || preview}>
              {saving ? 'Saving…' : draft.updatedAt ? 'Save changes' : 'Send your note'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
