export type SiteContextType = 'SYSTEM_OWNER' | 'TENANT' | 'UNKNOWN';

/**
 * Which kind of site a `/public/site` reply describes. A church's reply carries
 * `systemOwner: false` and no tenant ID.
 */
export function siteContextType(reply: Record<string, unknown>): SiteContextType {
  const declared = reply.contextType ?? reply.context;
  if (declared === 'SYSTEM_OWNER' || declared === 'TENANT') return declared;
  if (reply.systemOwner === true || reply.domain === 'system') return 'SYSTEM_OWNER';
  if (reply.systemOwner === false || reply.tenantId) return 'TENANT';
  return 'UNKNOWN';
}
