export function paginateCaption(caption: string): string[] {
  const text = caption.trim();
  if ([...text].length <= 550) return [text];

  const paragraphs = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (paragraphs.length < 2) return [text];

  const pages: string[] = [];
  let current = '';
  for (const paragraph of paragraphs) {
    const joined = current ? `${current}\n\n${paragraph}` : paragraph;
    if (current && [...joined].length > 420) {
      pages.push(current);
      current = paragraph;
    } else {
      current = joined;
    }
  }
  if (current) pages.push(current);
  return pages;
}
