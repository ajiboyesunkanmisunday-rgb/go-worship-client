/** The page a template's navigation route points to in this website. */
export function routeToHref(route: string): string {
  if (route === '/login') return '/auth/login';
  if (route.startsWith('/register')) return '/auth/signup';
  return route;
}

/**
 * A header's menu: each page once, with a way to get in touch. Home is left to
 * the logo and sign-in to its button.
 */
export function headerLinks(items: { route: string; label: string }[], contactLabel = 'Contact us') {
  const links = items
    .filter(({ label }) => !label.toLowerCase().includes('sign') && label.toLowerCase() !== 'login')
    .map(({ route, label }) => ({ href: routeToHref(route), label }))
    .filter(({ href }, i, all) => href !== '/' && all.findIndex((other) => other.href === href) === i);
  if (!links.some(({ href }) => href === '/contact')) links.push({ href: '/contact', label: contactLabel });
  return links;
}

/** Where "create an account" leads: the platform's own address takes a church registration, not a member sign-up. */
export function createAccountHref(site: { contextType?: string } | null, memberHref = '/auth/signup') {
  return site?.contextType === 'SYSTEM_OWNER' ? '/auth/register-church' : memberHref;
}

/** The header's button for someone without an account, or null when the site takes no new ones. */
export function accountLink(
  site: { contextType?: string; registration?: { customerRegistration?: boolean } } | null,
  labels: { create?: string; join?: string } = {}
) {
  if (site?.contextType === 'SYSTEM_OWNER') {
    return { href: createAccountHref(site), label: labels.create ?? 'Create account' };
  }
  if (site?.contextType === 'TENANT' && site.registration?.customerRegistration !== false) {
    return { href: '/auth/signup', label: labels.join ?? 'Join us' };
  }
  return null;
}

export type MenuLink = { href: string; label: string };
/** A menu entry: a page, or a heading that opens several pages. */
export type MenuEntry = MenuLink & { children?: MenuLink[] };

/** The most entries a church's header shows in its row. */
export const MAX_HEADER_ENTRIES = 5;

// Pages that belong together, tested against a link's label and address.
const MENU_GROUPS: RegExp[] = [
  /story|about|plan a visit|visit|new here|belief|leader|team|staff|history|mission|vision/,
  /communit|support|ministr|group|prayer|serve|volunteer|care|connect|giving|donat|resource/,
  /sermon|message|worship|live|watch|stream|media|video|series|podcast|listen/,
];

function groupOf(link: MenuLink): number {
  const text = `${link.label} ${link.href}`.toLowerCase();
  return MENU_GROUPS.findIndex((pattern) => pattern.test(text));
}

/**
 * A church header's menu in at most five entries. Related pages share one
 * heading, named after the first of them, and the pages that are left over go
 * under "More" when there are still too many.
 */
export function headerMenu(links: MenuLink[], moreLabel = 'More'): MenuEntry[] {
  const entries: MenuEntry[] = [];
  const pagesByGroup = new Map<number, MenuLink[]>();
  for (const link of links) {
    const group = groupOf(link);
    if (group < 0 || link.href === '/contact') {
      entries.push({ ...link });
      continue;
    }
    const pages = pagesByGroup.get(group);
    if (pages) {
      pages.push(link);
      continue;
    }
    pagesByGroup.set(group, [link]);
    entries.push({ ...link });
  }
  const grouped = entries.map((entry) => {
    const pages = [...pagesByGroup.values()].find(([first]) => first.href === entry.href);
    return pages && pages.length > 1 ? { ...entry, children: pages } : entry;
  });

  const contact = grouped.filter((entry) => entry.href === '/contact');
  const rest = grouped.filter((entry) => entry.href !== '/contact');
  const room = MAX_HEADER_ENTRIES - contact.length;
  if (rest.length <= room) return [...rest, ...contact];

  const folded = rest.slice(room - 1).flatMap((entry) => entry.children ?? [entry]);
  return [
    ...rest.slice(0, room - 1),
    { label: moreLabel, href: folded[0].href, children: folded },
    ...contact,
  ];
}
