import { useState } from 'react';
import type { Letter } from '../../lib/types';

type Props = { letters: Letter[]; preview?: boolean };

const sampleLetter: Letter = {
  title: 'A letter for you',
  body: 'Your own words will appear here when you add your letter.',
};

export function Letters({ letters, preview = false }: Props) {
  const [open, setOpen] = useState(false);
  const letter = letters[0] ?? (preview ? sampleLetter : null);
  if (!letter) return null;

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    window.setTimeout(() => {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('letter-panel')?.scrollIntoView?.({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }, 0);
  }

  return (
    <section className="letters section-shell" id="letters" aria-labelledby="letters-title">
      <div className="section-heading">
        <p className="eyebrow">A NOTE FROM ME</p>
        <h2 id="letters-title">A letter, just for you.</h2>
        <p>Open it whenever you feel like hearing from me.</p>
      </div>
      {preview && !letters.length && (
        <p className="letters__draft-note">Preview copy · Your own letter will appear here.</p>
      )}
      <button
        className={`letter-envelope${open ? ' is-open' : ''}`}
        type="button"
        aria-expanded={open}
        aria-controls="letter-panel"
        onClick={toggle}
      >
        <span className="letter-envelope__flap" aria-hidden="true" />
        <span className="letter-envelope__seal" aria-hidden="true">
          T
        </span>
        <span className="letter-envelope__inside">
          <span className="letter-envelope__eyebrow">FOR YOUR EYES ONLY</span>
          <span className="letter-envelope__title">{letter.title}</span>
          <span className="letter-envelope__action">
            {open ? 'Close letter' : 'Open letter'} <span aria-hidden="true">↗</span>
          </span>
        </span>
      </button>
      <article className="letter-paper" id="letter-panel" aria-label={letter.title} hidden={!open}>
        <p className="letter-paper__salutation">To you,</p>
        <h3>{letter.title}</h3>
        <p className="letter-paper__body">{letter.body}</p>
        {letter.signoff && <p className="letter-paper__signoff">{letter.signoff}</p>}
      </article>
    </section>
  );
}
