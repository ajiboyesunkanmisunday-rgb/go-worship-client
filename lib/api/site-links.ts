export type SiteLink = { label: string; route: string };

/** Public pages of this website, besides the ones a template supplies under /pages. */
const PAGES = new Set([
  '/',
  '/contact',
  '/documentation',
  '/downloads',
  '/events',
  '/live',
  '/plans',
  '/privacy',
  '/sermons',
  '/support',
  '/terms',
]);

function ownRoute(route: string): string {
  if (route === '/login') return '/auth/login';
  if (route.startsWith('/register/tenant')) return '/auth/register-church';
  if (route.startsWith('/register')) return '/auth/signup';
  return route;
}

function leadsSomewhere(route: string, pageSlugs: string[]): boolean {
  if (/^https?:\/\//.test(route)) return true;
  const path = route.split(/[?#]/)[0];
  if (PAGES.has(path) || path.startsWith('/auth/') || path.startsWith('/dashboard')) return true;
  return pageSlugs.some((slug) => path === `/pages/${slug}`);
}

/** A template's links, leaving out those that lead to pages the website does not have. */
export function siteLinks(links: unknown, pageSlugs: string[]): SiteLink[] {
  if (!Array.isArray(links)) return [];
  return links
    .map((link: Record<string, unknown> | null) => ({
      label: String(link?.label ?? ''),
      route: ownRoute(String(link?.route ?? '')),
    }))
    .filter((link) => link.label && leadsSomewhere(link.route, pageSlugs));
}
