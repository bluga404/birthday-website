import type { VerseQuote as Verse } from '../../lib/types';

type Props = { verse: Verse | null };

export function VerseQuote({ verse }: Props) {
  if (!verse) return null;

  return (
    <section className="verse-quote section-shell" id="verse" aria-labelledby="verse-title">
      <div className="verse-quote__inner">
        <p className="eyebrow">A VERSE TO KEEP CLOSE</p>
        <h2 id="verse-title">For the days ahead.</h2>
        <blockquote>
          {verse.text.split(/\n\s*\n/).map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </blockquote>
        <cite>{verse.reference}</cite>
      </div>
    </section>
  );
}
