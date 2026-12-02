import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { VerseQuote } from './VerseQuote';

afterEach(cleanup);

describe('verse after the photo journey', () => {
  it('renders the supplied passage and reference as a quotation', () => {
    render(
      <VerseQuote
        verse={{ reference: 'Matius 13:18–23', text: '18 First verse.\n\n19 Second verse.' }}
      />,
    );
    expect(screen.getByRole('blockquote')).toHaveTextContent('18 First verse.');
    expect(screen.getByRole('blockquote')).toHaveTextContent('19 Second verse.');
    expect(screen.getByText('Matius 13:18–23')).toBeInTheDocument();
  });

  it('omits the section until private verse text is ready', () => {
    render(<VerseQuote verse={null} />);
    expect(screen.queryByRole('heading', { name: 'For the days ahead.' })).not.toBeInTheDocument();
  });
});
