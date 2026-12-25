type SearchParams = Record<string, string | string[] | undefined>;

/** A path with the page's query string carried over. */
export function pathWithQuery(path: string, params: SearchParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const item of [value ?? []].flat()) query.append(key, item);
  }
  return `${path}${query.size ? `?${query}` : ''}`;
}
