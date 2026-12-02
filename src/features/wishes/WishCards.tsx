import type { Wish } from '../../lib/types';

type Props = { wishes: Wish[] };

export function WishCards({ wishes }: Props) {
  return (
    <section className="wishes section-shell" id="wishes" aria-labelledby="wishes-title">
      <div className="section-heading">
        <p className="eyebrow">WORDS FROM YOUR PEOPLE</p>
        <h2 id="wishes-title">So many reasons to celebrate you.</h2>
        <p>Little pieces of love, gathered here for your birthday.</p>
      </div>
      {wishes.length ? (
        <div className="wish-grid">
          {wishes.map((wish, index) => (
            <article className="wish-card" key={wish.id}>
              <span className="wish-card__number">{String(index + 1).padStart(2, '0')}</span>
              <p className="wish-card__message">{wish.message}</p>
              <p className="wish-card__sender">— {wish.displayName}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="quiet-card">
          <p>The wishes are still being gathered with care.</p>
        </div>
      )}
    </section>
  );
}
