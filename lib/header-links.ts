/** The page a template's navigation route points to in this website. */
export function routeToHref(route: string): string {
  if (route === '/login') return '/auth/login';
  if (route.startsWith('/register')) return '/auth/signup';
  return route;
}

/** A site's navigation links without its sign-in entry, which headers show as a button. */
export function headerLinks(items: { route: string; label: string }[]) {
  return items
    .filter(({ label }) => !label.toLowerCase().includes('sign') && label.toLowerCase() !== 'login')
    .map(({ route, label }) => ({ href: routeToHref(route), label }));
}
