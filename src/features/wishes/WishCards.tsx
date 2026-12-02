import { useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import type { Wish } from '../../lib/types';

type Props = { wishes: Wish[] };

export function WishCards({ wishes }: Props) {
  const [index, setIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const activeIndex = Math.min(index, wishes.length - 1);
  const active = wishes[activeIndex];

  function go(direction: number) {
    setIndex(Math.min(Math.max(activeIndex + direction, 0), wishes.length - 1));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(-1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(1);
    }
  }

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const horizontal = touch.clientX - start.x;
    const vertical = touch.clientY - start.y;
    if (Math.abs(horizontal) > 60 && Math.abs(horizontal) > Math.abs(vertical) * 1.25) {
      go(horizontal < 0 ? 1 : -1);
    }
  }

  return (
    <section className="wishes section-shell" id="wishes" aria-labelledby="wishes-title">
      <div className="section-heading">
        <p className="eyebrow">WORDS FROM YOUR PEOPLE</p>
        <h2 id="wishes-title">So many reasons to celebrate you.</h2>
        <p>Little pieces of love, gathered here for your birthday.</p>
      </div>
      {active ? (
        <div
          className="wish-slider"
          role="region"
          aria-roledescription="carousel"
          aria-label="Birthday wishes"
          tabIndex={0}
          onKeyDown={onKeyDown}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onTouchCancel={() => {
            touchStart.current = null;
          }}
        >
          <div aria-live="polite" aria-atomic="true">
            <article className={`wish-card wish-card--tone-${activeIndex % 4}`} key={active.id}>
              <span className="wish-card__number">
                Wish {String(activeIndex + 1).padStart(2, '0')}
              </span>
              <p className="wish-card__message">{active.message}</p>
              <p className="wish-card__sender">— {active.displayName}</p>
            </article>
          </div>
          <div className="wish-slider__controls">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={activeIndex === 0}
              aria-label="Previous wish"
            >
              ←
            </button>
            <p className="wish-slider__count">
              {activeIndex + 1} of {wishes.length}
            </p>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={activeIndex === wishes.length - 1}
              aria-label="Next wish"
            >
              →
            </button>
          </div>
        </div>
      ) : (
        <div className="quiet-card">
          <p>The wishes are still being gathered with care.</p>
        </div>
      )}
    </section>
  );
}
