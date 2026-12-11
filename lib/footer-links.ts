/** The addresses an account saves with its branding. */
export type BrandAddresses = {
  homeUrl?: string;
  supportUrl?: string;
  termsUrl?: string;
  privacyUrl?: string;
  docsUrl?: string;
};

function webAddress(value: string | undefined, fallback: string): string {
  if (!value || !URL.canParse(value)) return fallback;
  const url = new URL(value);
  const web = url.protocol === 'https:' || url.protocol === 'http:';
  return web && !url.username && !url.password ? url.href : fallback;
}

/** The footer's information links: a saved web address where there is one, else this site's own page. */
export function informationLinks(addresses: BrandAddresses = {}) {
  return [
    { label: 'Home', route: webAddress(addresses.homeUrl, '/') },
    { label: 'Support', route: webAddress(addresses.supportUrl, '/support') },
    { label: 'Terms', route: webAddress(addresses.termsUrl, '/terms') },
    { label: 'Privacy', route: webAddress(addresses.privacyUrl, '/privacy') },
    { label: 'Documentation', route: webAddress(addresses.docsUrl, '/documentation') },
    { label: 'Downloads', route: '/downloads' },
  ];
}

/** A link to the account's X profile, when the saved handle is a usable one. */
export function socialHandleLink(handle: string | undefined) {
  const name = handle?.trim().replace(/^@/, '');
  return name && /^[A-Za-z0-9_]{1,15}$/.test(name) ? { label: 'X', route: `https://x.com/${name}` } : undefined;
}
