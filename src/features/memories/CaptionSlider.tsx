import { useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { paginateCaption } from './captionPages';

type Props = { caption: string; month: string };

export function CaptionSlider({ caption, month }: Props) {
  const pages = paginateCaption(caption);
  const [page, setPage] = useState(0);
  const currentPage = Math.min(page, pages.length - 1);
  const touchStart = useRef<number | null>(null);

  function move(direction: number) {
    setPage((current) => Math.min(Math.max(current + direction, 0), pages.length - 1));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (pages.length < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    event.stopPropagation();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  }

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (pages.length < 2) return;
    event.stopPropagation();
    touchStart.current = event.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (pages.length < 2) return;
    event.stopPropagation();
    if (touchStart.current === null) return;
    const difference = event.changedTouches[0]?.clientX - touchStart.current;
    if (difference && Math.abs(difference) > 50) move(difference < 0 ? 1 : -1);
    touchStart.current = null;
  }

  return (
    <div
      className="memory-caption"
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="memory-caption__text" aria-live="polite" aria-atomic="true">
        {pages[currentPage].split(/\n\s*\n/).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      {pages.length > 1 && (
        <div
          className="memory-caption__controls"
          role="group"
          aria-label={`${month} caption pages`}
        >
          <button
            type="button"
            className="button-quiet"
            onClick={() => move(-1)}
            disabled={currentPage === 0}
            aria-label={`Previous part of ${month} story`}
          >
            ←
          </button>
          <span aria-label={`Part ${currentPage + 1} of ${pages.length}`}>
            {String(currentPage + 1).padStart(2, '0')} / {String(pages.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            className="button-quiet"
            onClick={() => move(1)}
            disabled={currentPage === pages.length - 1}
            aria-label={`Next part of ${month} story`}
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
