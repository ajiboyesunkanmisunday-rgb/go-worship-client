/**
 * Platform roles by rank. The API gives each role a priority, lowest number first:
 * Super System Administrator, System Administrator, System Support, System Auditor.
 */
type RankedRole = {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  priority?: number;
  active?: boolean;
  authorityScope?: string;
};

// The system creates this account itself; no screen may add it or give it to anyone.
const SYSTEM_CREATED = ['SUPER_SYSTEM_ADMIN', 'SYSTEM_SUPER_ADMIN', 'SUPER_ADMIN'];

const plainCode = (code: string) => code.toUpperCase().replace(/^ROLE_/, '');

/** The roles from the most senior to the least; a role without a rank goes last. */
export function byRank<T extends { priority?: number }>(roles: T[]): T[] {
  return [...roles].sort((a, b) => (a.priority ?? Infinity) - (b.priority ?? Infinity));
}

/** The active platform roles, most senior first. */
export function platformRoles<T extends RankedRole>(roles: T[]): T[] {
  return byRank(roles.filter((role) => role.code && role.active !== false && role.authorityScope === 'SYSTEM_OWNER'));
}

/**
 * The platform roles an account may give: only those ranked below its own best
 * role, and never the one the system creates. An account with no platform role gives none.
 */
export function grantablePlatformRoles<T extends RankedRole>(roles: T[], heldCodes: string[]): T[] {
  const all = platformRoles(roles);
  const held = new Set(heldCodes.map(plainCode));
  const own = all.filter((role) => held.has(role.code!)).map((role) => role.priority ?? Infinity);
  if (!own.length) return [];
  const best = Math.min(...own);
  return all.filter((role) => (role.priority ?? Infinity) > best && !SYSTEM_CREATED.includes(role.code!));
}

export const isSystemCreated = (codes: string[]) => codes.some((code) => SYSTEM_CREATED.includes(plainCode(code)));
