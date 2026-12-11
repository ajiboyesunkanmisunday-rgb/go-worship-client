/**
 * The address a notification may open: a page on this site or a secure web
 * address. Anything else, such as a script address, is refused.
 */
export function notificationLink(url?: string): string | null {
  if (!url) return null;
  if (url.startsWith('https://')) return url;
  return url.startsWith('/') && !url.startsWith('//') && !url.includes('\\') ? url : null;
}
