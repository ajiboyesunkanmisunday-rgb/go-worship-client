/**
 * How widely a platform message goes. The API calls several chosen churches a
 * group; in each church it reaches the administrators and staff.
 */
export const REACH = [
  { value: 'all', label: 'All tenants' },
  { value: 'one', label: 'One tenant' },
  { value: 'several', label: 'Several tenants' },
] as const;

export type Reach = (typeof REACH)[number]['value'];

export function platformAudience(reach: Reach, tenantIds: string[]) {
  if (reach === 'all') return { audienceMode: 'ALL' as const, tenantIds: undefined };
  return { audienceMode: reach === 'one' ? ('INDIVIDUAL' as const) : ('GROUP' as const), tenantIds };
}

/** The API shows only a notification on Announcements, never a message. */
export const churchMessageType = (announcement: boolean | undefined) =>
  announcement ? ('NOTIFICATION' as const) : ('MESSAGE' as const);
