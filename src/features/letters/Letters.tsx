import { useState } from 'react';
import type { Letter } from '../../lib/types';

type Props = { letters: Letter[]; preview?: boolean };

const sampleLetters: Letter[] = [
  {
    title: 'What I admire about you',
    body: 'Your first letter will appear here when you add your own words.',
    signoff: 'With love, me',
  },
  {
    title: 'A moment I’ll keep',
    body: 'Your second letter will hold a memory you want her to remember.',
    signoff: 'With love, me',
  },
  {
    title: 'My wish for us',
    body: 'Your third letter will look toward the year ahead together.',
    signoff: 'With love, me',
  },
];

export function Letters({ letters, preview = false }: Props) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const shown = letters.length ? letters : preview ? sampleLetters : [];
  if (!shown.length) return null;

  function toggle(index: number) {
    if (openIndex === index) {
      setOpenIndex(null);
      return;
    }
    setOpenIndex(index);
    window.setTimeout(() => {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      document.getElementById(`letter-panel-${index}`)?.scrollIntoView?.({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }, 0);
  }

  return (
    <section className="letters section-shell" id="letters" aria-labelledby="letters-title">
      <div className="section-heading">
        <p className="eyebrow">A FEW WORDS FROM ME</p>
        <h2 id="letters-title">Three little letters, just for you.</h2>
        <p>Open them whenever you feel like hearing from me.</p>
      </div>
      {preview && !letters.length && (
        <p className="letters__draft-note">Preview copy · Your own letters will appear here.</p>
      )}
      <div className="letters__envelopes">
        {shown.map((letter, index) => (
          <button
            className={`letter-envelope${openIndex === index ? ' is-open' : ''}`}
            type="button"
            key={index}
            aria-expanded={openIndex === index}
            aria-controls={`letter-panel-${index}`}
            onClick={() => toggle(index)}
          >
            <span className="letter-envelope__heart" aria-hidden="true">
              ♡
            </span>
            <span className="letter-envelope__title">{letter.title}</span>
            <span className="letter-envelope__action">
              {openIndex === index ? 'Close letter' : 'Open letter'}
              <span aria-hidden="true"> ↗</span>
            </span>
          </button>
        ))}
      </div>
      {shown.map((letter, index) => (
        <article
          className="letter-paper"
          key={index}
          id={`letter-panel-${index}`}
          aria-label={letter.title}
          hidden={openIndex !== index}
        >
          <p className="letter-paper__salutation">To you,</p>
          <h3>{letter.title}</h3>
          <p className="letter-paper__body">{letter.body}</p>
          {letter.signoff && <p className="letter-paper__signoff">{letter.signoff}</p>}
        </article>
      ))}
    </section>
  );
}
