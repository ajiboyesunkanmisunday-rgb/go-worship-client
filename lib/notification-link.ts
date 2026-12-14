/**
 * The address a notification may open: a page on this site or a secure web
 * address. Anything else, such as a script address, is refused.
 */
export function notificationLink(url?: string): string | null {
  if (!url) return null;
  if (url.startsWith('https://')) return url;
  return url.startsWith('/') && !url.startsWith('//') && !url.includes('\\') ? url : null;
}

/**
 * The optional link and Announcements choice of a message form. The API takes
 * only a page on this site as the link.
 */
export function messageExtras(form: FormData) {
  const link = String(form.get('link') ?? '').trim();
  if (link && !(link.startsWith('/') && notificationLink(link))) {
    return { error: 'Enter a page on this site, starting with a single /.' } as const;
  }
  return {
    actionUrl: link || undefined,
    announcement: form.get('announcement') === 'on' || undefined,
  } as const;
}
