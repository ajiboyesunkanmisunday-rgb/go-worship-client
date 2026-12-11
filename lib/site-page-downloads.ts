/** A file address from the API, sent through this site so it resolves for the current church. */
export function sitePageFileHref(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const own = /^(?:https:\/\/[^/]+)?\/api\/v1\/(public\/site-pages\/[^\s\\]*)$/.exec(url);
  if (own) return `/bff/gw/${own[1]}`;
  return /^https:\/\/\S+$/.test(url) ? url : undefined;
}

/** The files a published page offers. */
export function sitePageDownloads(page: { mode: string; downloadUrl?: string; textDownloadUrl?: string }) {
  const main = sitePageFileHref(page.downloadUrl);
  const text = sitePageFileHref(page.textDownloadUrl);
  return [
    ...(main ? [{ label: page.mode === 'DOCUMENT' ? 'Download original document' : 'Download PDF', href: main }] : []),
    ...(text ? [{ label: 'Download text', href: text }] : []),
  ];
}
