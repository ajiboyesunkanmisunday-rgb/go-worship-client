/** Single-character edits (insert, delete, replace, swap) between two words, or more than `limit`. */
function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  let beforePrevious: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, beforePrevious[j - 2] + 1);
      }
      row.push(best);
    }
    beforePrevious = previous;
    previous = row;
  }
  return previous[b.length];
}

/** Longer words forgive more slips: none under 4 letters, one up to 7, two beyond. */
function typosAllowed(word: string): number {
  if (word.length < 4) return 0;
  return word.length < 8 ? 1 : 2;
}

/** True when the word is in the text, or a word of the text is a typo of it. */
function wordFound(word: string, text: string, tokens: string[]): boolean {
  if (text.includes(word)) return true;
  const allowed = typosAllowed(word);
  if (allowed === 0) return false;
  return tokens.some(
    (token) =>
      editDistance(word, token, allowed) <= allowed ||
      (token.length > word.length && editDistance(word, token.slice(0, word.length), allowed) <= allowed)
  );
}

/**
 * True when every word typed is found, in any order, in at least one of the fields.
 * A word of four letters or more still matches when it is a slip of the pen away from a word in the fields.
 */
export function matchesSearch(query: string, ...fields: unknown[]): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = fields
    .filter((field) => field !== undefined && field !== null)
    .map((field) => String(field).toLowerCase())
    .join(' ');
  const tokens = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return words.every((word) => wordFound(word, text, tokens));
}
