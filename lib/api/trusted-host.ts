import { BlockList, isIP } from 'node:net';
import { PLATFORM_DOMAIN } from '../web-address.ts';

/** The name every custom domain is told to point at. */
const INGRESS_HOST = `custom-domains.${PLATFORM_DOMAIN}`;

const REMEMBERED_MS = 60_000;
const MOST_REMEMBERED = 1_000;

type Checks = {
  addressesOf: (name: string) => Promise<string[]>;
  findChurch: (name: string) => Promise<string | null>;
  /** Addresses of this server that the ingress name does not publish. */
  extraAddresses?: string[];
  now?: () => number;
};

const family = (address: string) => (isIP(address) === 6 ? 'ipv6' : 'ipv4');

/**
 * Says whether the web server may fetch from a host that a visitor named. A Host
 * header can name anything, so outside the platform's domain a host is trusted
 * only when all its addresses are this server's and a church is registered at it.
 */
export function trustedHostCheck({ addressesOf, findChurch, extraAddresses = [], now = Date.now }: Checks) {
  const seen = new Map<string, { trusted: boolean; until: number }>();

  async function pointsHere(name: string) {
    const [theirs, ingress] = await Promise.all([addressesOf(name).catch(() => []), addressesOf(INGRESS_HOST)]);
    const ours = new BlockList();
    for (const address of [...ingress, ...extraAddresses]) {
      if (isIP(address)) ours.addAddress(address, family(address));
    }
    return theirs.length > 0 && theirs.every((address) => ours.check(address, family(address)));
  }

  return async (name: string): Promise<boolean> => {
    if (name.endsWith(`.${PLATFORM_DOMAIN}`)) return true;
    const known = seen.get(name);
    if (known && now() < known.until) return known.trusted;
    let trusted: boolean;
    try {
      trusted = (await pointsHere(name)) && (await findChurch(name)) !== null;
    } catch (error) {
      // Not remembered, so a passing outage does not lock a church's domain out.
      console.error('Could not check a visited host:', error instanceof Error ? error.message : error);
      return false;
    }
    if (seen.size >= MOST_REMEMBERED) seen.clear();
    seen.set(name, { trusted, until: now() + REMEMBERED_MS });
    return trusted;
  };
}
