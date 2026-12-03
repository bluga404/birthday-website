import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import type { Photo } from '../../lib/types';
import { CaptionSlider } from './CaptionSlider';
import { PrivatePhoto } from './PrivatePhoto';
import { loadPrivatePhoto, prefetchPrivatePhoto } from './photoCache';

const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

type Props = {
  photos: Photo[];
  heroTitle: string;
  openingNote: string;
  token: string;
  preview?: boolean;
};

export function Memories({ photos, heroTitle, openingNote, token, preview = false }: Props) {
  const opening = useMemo(
    () => photos.filter((photo) => photo.placement === 'opening').sort((a, b) => a.order - b.order),
    [photos],
  );
  const monthly = useMemo(
    () => photos.filter((photo) => photo.placement === 'monthly').sort((a, b) => a.order - b.order),
    [photos],
  );
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const active = monthly[index];

  useEffect(() => {
    if (!active || active.available === false) return;
    let stillHere = true;
    void loadPrivatePhoto(token, active.id)
      .then(() => {
        if (!stillHere) return;
        for (const nearby of [monthly[index + 1], monthly[index - 1]]) {
          if (nearby && nearby.available !== false) prefetchPrivatePhoto(token, nearby.id);
        }
      })
      .catch(() => {});
    return () => {
      stillHere = false;
    };
  }, [active, index, monthly, token]);

  function go(direction: number) {
    setIndex((current) => Math.min(Math.max(current + direction, 0), monthly.length - 1));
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
    touchStart.current = event.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStart.current === null) return;
    const difference = event.changedTouches[0]?.clientX - touchStart.current;
    if (difference && Math.abs(difference) > 50) go(difference < 0 ? 1 : -1);
    touchStart.current = null;
  }

  return (
    <>
      <section className="hero section-shell" id="opening" aria-labelledby="hero-title">
        <div className="hero__copy">
          <p className="eyebrow">To My one and only girlfriend</p>
          <h1 id="hero-title">{heroTitle || 'A story for you.'}</h1>
          <p className="hero__note">{openingNote || 'A letter made just for you will be here.'}</p>
          <a
            href="#memories"
            className="text-link"
            onClick={(event) => {
              if (!preview) return;
              event.preventDefault();
              document.getElementById('memories')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Walk through this year <span aria-hidden="true">↘</span>
          </a>
        </div>
        <div className="hero__collage" aria-label="Three opening portraits">
          {opening.map((photo, photoIndex) => (
            <PrivatePhoto
              key={photo.id}
              photo={photo}
              token={token}
              label={`OPENING ${String(photoIndex + 1).padStart(2, '0')}`}
              className={`hero__photo hero__photo--${photoIndex + 1}`}
            />
          ))}
        </div>
      </section>

      <section className="memories section-shell" id="memories" aria-labelledby="memories-title">
        <div className="section-heading">
          <p className="eyebrow">TWELVE LITTLE CHAPTERS</p>
          <h2 id="memories-title">A year, one month at a time.</h2>
          <p>One photograph for every month that brought you closer to this day.</p>
        </div>
        {active && (
          <div
            className="memory-stage"
            tabIndex={0}
            onKeyDown={onKeyDown}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            aria-label="Monthly photo slider. Use arrow keys or swipe to change month."
          >
            <div className="memory-stage__photo-wrap">
              <PrivatePhoto
                key={active.id}
                photo={active}
                token={token}
                label={monthNames[(active.month ?? 1) - 1].toUpperCase()}
                className="memory-stage__photo"
              />
              <span className="memory-stage__number">
                {String(index + 1).padStart(2, '0')} / {String(monthly.length).padStart(2, '0')}
              </span>
            </div>
            <div className="memory-stage__details">
              <p className="eyebrow">2026 MEMORY</p>
              <h3 aria-live="polite">{monthNames[(active.month ?? 1) - 1]}</h3>
              <CaptionSlider
                key={active.id}
                caption={active.caption || 'A small moment, held close.'}
                month={monthNames[(active.month ?? 1) - 1]}
              />
              <div className="memory-stage__controls">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  disabled={index === 0}
                  aria-label="Previous month"
                >
                  ←
                </button>
                <div className="memory-stage__progress" aria-hidden="true">
                  <span style={{ width: `${((index + 1) / monthly.length) * 100}%` }} />
                </div>
                <button
                  type="button"
                  onClick={() => go(1)}
                  disabled={index === monthly.length - 1}
                  aria-label="Next month"
                >
                  →
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
