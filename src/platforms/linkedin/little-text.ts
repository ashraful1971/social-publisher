const RESERVED = /[|{}@[\]()<>#\\*_~]/g;
const HASHTAG = /(?<=^|\s)(#[\p{L}\p{M}\p{N}_]+)/u;

/**
 * Converts plain text to LinkedIn's "little" text format: reserved characters are escaped so they
 * show as written, and `#word` becomes a hashtag.
 */
export function toLittleText(text: string): string {
  return text
    .split(HASHTAG)
    .map((part, index) => (index % 2 === 1 ? `{hashtag|\\#|${escape(part.slice(1))}}` : escape(part)))
    .join('');
}

function escape(text: string): string {
  return text.replace(RESERVED, (char) => `\\${char}`);
}
