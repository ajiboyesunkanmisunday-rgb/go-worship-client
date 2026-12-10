const HOSTNAME = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * A church's full web address from what a person typed: its short name, its
 * address or a link pasted from the browser. Null when it cannot be an address.
 */
export function churchDomain(typed: string, rootDomain: string): string | null {
  const host = typed.trim().toLowerCase().replace(/^https?:\/\//, '').split(/[/?#:]/)[0];
  if (!host) return null;
  const full = host.includes('.') ? host : `${host}.${rootDomain}`;
  return HOSTNAME.test(full) ? full : null;
}

/**
 * The host a request arrived on, when it could be a church's own address or
 * custom domain: a public host name that is not one of the platform's.
 */
export function visitedDomain(host: string, isPlatformHost: (name: string) => boolean): string | null {
  const name = host.split(':')[0].trim().toLowerCase();
  return HOSTNAME.test(name) && !isPlatformHost(name) ? name : null;
}
