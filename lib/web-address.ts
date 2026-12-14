/** A church is reached on a go-worship.com subdomain or on its own domain. */
export type WebAddressType = 'subdomain' | 'custom';

export const PLATFORM_DOMAIN = 'go-worship.com';
/** Subdomains the platform itself answers on. */
const RESERVED = ['admin', 'api', 'app', 'auth', 'cac', 'www'];
const LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
const DOMAIN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * What a subdomain box keeps as someone types. A trailing hyphen stays, so that
 * the next word can follow it; `webAddressError` refuses one that is left there.
 */
export function typedSubdomain(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-/, '');
}

/** The host the church would be reached on, or '' when nothing has been entered. */
export function webAddressHost(type: WebAddressType, value: string): string {
  const name = value.trim().toLowerCase();
  return name && type === 'subdomain' ? `${name}.${PLATFORM_DOMAIN}` : name;
}

/** Why the entered address cannot be used, or null when it can. */
export function webAddressError(
  type: WebAddressType,
  value: string,
  churches: { name: string; domain: string }[] = []
): string | null {
  const name = value.trim().toLowerCase();
  if (!name) {
    return type === 'subdomain' ? 'Enter a subdomain for the church.' : 'Enter the church’s own domain.';
  }
  if (type === 'subdomain') {
    if (!LABEL.test(name)) {
      return 'Use letters, numbers and hyphens only, up to 63 characters, not starting or ending with a hyphen.';
    }
    if (RESERVED.includes(name)) return `“${name}” is used by the platform. Choose another subdomain.`;
  } else {
    if (!DOMAIN.test(name)) return 'Enter the domain only, such as yourchurch.org, without https:// or a path.';
    if (name === PLATFORM_DOMAIN || name.endsWith(`.${PLATFORM_DOMAIN}`)) {
      return `For a ${PLATFORM_DOMAIN} address, choose Hosted subdomain.`;
    }
  }
  const host = webAddressHost(type, name);
  const holder = churches.find((church) => church.domain.toLowerCase() === host);
  return holder ? `${host} is already used by ${holder.name}.` : null;
}
