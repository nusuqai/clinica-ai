/** Minimal Markdown → blocks parser for read-only documents (no external library). */

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'bullet'; text: string }
  | { type: 'ordered'; index: string; text: string }
  | { type: 'quote'; text: string }
  | { type: 'divider' };

export interface InlineSegment {
  text: string;
  isBold: boolean;
}

const HEADING = /^(#{1,6})\s+(.*)$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const ORDERED = /^\s*(\d+)[.)]\s+(.*)$/;
const QUOTE = /^>\s?(.*)$/;
const DIVIDER = /^(-{3,}|\*{3,}|_{3,})$/;

/** Removes link/image/code syntax, keeping the readable text. */
const cleanInline = (text: string) =>
  text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1$2')
    .trim();

export function parseMarkdown(source: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', text: cleanInline(paragraph.join(' ')) });
      paragraph = [];
    }
  };

  source
    .replace(/\r\n/g, '\n')
    .split('\n')
    .forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line || line.startsWith('```')) {
        flushParagraph();
        return;
      }
      if (DIVIDER.test(line)) {
        flushParagraph();
        blocks.push({ type: 'divider' });
        return;
      }
      const heading = HEADING.exec(line);
      if (heading) {
        flushParagraph();
        const level = Math.min(heading[1].length, 3) as 1 | 2 | 3;
        blocks.push({ type: 'heading', level, text: cleanInline(heading[2].replace(/\*\*/g, '')) });
        return;
      }
      const bullet = BULLET.exec(rawLine);
      if (bullet) {
        flushParagraph();
        blocks.push({ type: 'bullet', text: cleanInline(bullet[1]) });
        return;
      }
      const ordered = ORDERED.exec(rawLine);
      if (ordered) {
        flushParagraph();
        blocks.push({ type: 'ordered', index: ordered[1], text: cleanInline(ordered[2]) });
        return;
      }
      const quote = QUOTE.exec(line);
      if (quote) {
        flushParagraph();
        blocks.push({ type: 'quote', text: cleanInline(quote[1]) });
        return;
      }
      paragraph.push(line);
    });

  flushParagraph();
  return blocks;
}

/** Splits `**bold**` runs out of a line of text. */
export function parseInline(text: string): InlineSegment[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('**') && part.endsWith('**') && part.length > 4
        ? { text: part.slice(2, -2), isBold: true }
        : { text: part.replace(/\*\*/g, ''), isBold: false }
    );
}
