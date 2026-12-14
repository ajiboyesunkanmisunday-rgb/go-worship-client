import { createHash } from 'node:crypto';

/**
 * Which church each account signed in to from a browser, kept as `hash.tenantId`
 * entries, newest first. The address itself is not stored.
 */
const LIMIT = 5;
const ENTRY = /^[0-9a-f]{32}\.[0-9A-Za-z-]{1,64}$/;

const key = (account: string) =>
  createHash('sha256').update(account.trim().toLowerCase()).digest('hex').slice(0, 32);

const entries = (cookie: string | undefined) => (cookie ?? '').split('|').filter((entry) => ENTRY.test(entry));

export function knownChurch(cookie: string | undefined, account: string): string | null {
  const prefix = `${key(account)}.`;
  return entries(cookie).find((entry) => entry.startsWith(prefix))?.slice(prefix.length) ?? null;
}

export function withKnownChurch(cookie: string | undefined, accounts: string[], tenantId: string): string {
  const added = [...new Set(accounts.map(key))].map((hash) => `${hash}.${tenantId}`);
  const hashes = new Set(added.map((entry) => entry.split('.')[0]));
  const kept = entries(cookie).filter((entry) => !hashes.has(entry.split('.')[0]));
  return [...added, ...kept].slice(0, LIMIT).join('|');
}

/** The domain of an email address, which may be a church's own domain. */
export function emailDomain(account: string): string | null {
  const [name, domain, ...rest] = account.trim().toLowerCase().split('@');
  return name && domain && rest.length === 0 ? domain : null;
}
