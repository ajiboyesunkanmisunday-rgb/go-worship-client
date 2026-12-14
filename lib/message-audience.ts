/** Who a platform message can be limited to, in the API's own groups. */
export const PLATFORM_AUDIENCES = [
  { value: '', label: 'Everyone', groups: [] },
  { value: 'church-admins', label: 'Church administrators', groups: ['TENANT_ADMIN'] },
  { value: 'church-staff', label: 'Church staff', groups: ['TENANT_USER'] },
  { value: 'members', label: 'Members', groups: ['CUSTOMER'] },
  { value: 'guests', label: 'Guests', groups: ['GUEST'] },
  { value: 'platform-staff', label: 'Platform staff', groups: ['SUPER_SYSTEM_ADMIN', 'SYSTEM_ADMIN', 'SYSTEM'] },
] as const;

export type PlatformAudience = (typeof PLATFORM_AUDIENCES)[number]['value'];

/** The audience of a platform message. Platform staff belong to no church. */
export function platformAudience(audience: PlatformAudience, tenantId: string) {
  const groups: readonly string[] = PLATFORM_AUDIENCES.find((item) => item.value === audience)?.groups ?? [];
  const tenantIds = tenantId && audience !== 'platform-staff' ? [tenantId] : undefined;
  if (groups.length > 0) return { audienceMode: 'GROUP' as const, audienceGroups: [...groups], tenantIds };
  return { audienceMode: tenantIds ? ('INDIVIDUAL' as const) : ('ALL' as const), tenantIds };
}
