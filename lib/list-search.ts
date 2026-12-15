/** True when every word typed appears, in any order, in at least one of the fields. */
export function matchesSearch(query: string, ...fields: unknown[]): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = fields
    .filter((field) => field !== undefined && field !== null)
    .map((field) => String(field).toLowerCase())
    .join(' ');
  return words.every((word) => text.includes(word));
}
