const HOSTNAME = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * The host a request arrived on, when it could be a church's own address or
 * custom domain: a public host name that is not one of the platform's.
 */
export function visitedDomain(host: string, isPlatformHost: (name: string) => boolean): string | null {
  const name = host.split(':')[0].trim().toLowerCase();
  return HOSTNAME.test(name) && !isPlatformHost(name) ? name : null;
}
