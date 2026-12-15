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
