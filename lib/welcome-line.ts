import type { SiteContext } from './api/bootstrap';

const PLATFORM_LINE = 'Go-Worship church administration and giving platform.';

/** The church's name on a church's own address; undefined on the platform's. */
export function churchName(context: SiteContext | null): string | undefined {
  if (context?.contextType !== 'TENANT') return undefined;
  return context.branding?.organizationName ?? context.displayName;
}

/** The line under the heading of the sign-in and sign-up screens. */
export function welcomeLine(context: SiteContext | null): string {
  const church = churchName(context);
  return church ? `Welcome to ${church}.` : PLATFORM_LINE;
}
