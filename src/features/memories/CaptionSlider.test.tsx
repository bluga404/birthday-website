import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CaptionSlider } from './CaptionSlider';
import { paginateCaption } from './captionPages';

afterEach(cleanup);

const paragraphs = [170, 125, 175, 204, 107, 239].map((length, index) =>
  `${index + 1} ${'word '.repeat(Math.ceil(length / 5))}`.slice(0, length).trim(),
);
const longCaption = paragraphs.join('\n\n');

describe('monthly caption pages', () => {
  it('keeps every paragraph in order across three balanced pages', () => {
    const pages = paginateCaption(longCaption);
    expect(pages).toHaveLength(3);
    expect(pages.flatMap((page) => page.split('\n\n'))).toEqual(paragraphs);
    expect(paginateCaption('A short memory.')).toEqual(['A short memory.']);
  });

  it('changes only the caption page with its own controls and arrow keys', () => {
    const monthKeyDown = vi.fn();
    render(
      <div onKeyDown={monthKeyDown}>
        <CaptionSlider caption={longCaption} month="December" />
      </div>,
    );
    const next = screen.getByRole('button', { name: 'Next part of December story' });
    const previous = screen.getByRole('button', { name: 'Previous part of December story' });
    expect(previous).toBeDisabled();
    expect(screen.getByText(paragraphs[0])).toBeVisible();
    expect(screen.queryByText(paragraphs[2])).not.toBeInTheDocument();

    fireEvent.click(next);
    expect(screen.getByText(paragraphs[2])).toBeVisible();
    expect(screen.getByLabelText('Part 2 of 3')).toBeInTheDocument();
    fireEvent.keyDown(next, { key: 'ArrowRight' });
    expect(screen.getByText(paragraphs[4])).toBeVisible();
    expect(next).toBeDisabled();
    expect(monthKeyDown).not.toHaveBeenCalled();
    fireEvent.click(previous);
    expect(screen.getByText(paragraphs[2])).toBeVisible();
  });
});
