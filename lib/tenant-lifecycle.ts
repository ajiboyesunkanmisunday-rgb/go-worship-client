export type TenantLifecycleAction = 'suspend' | 'activate';

/**
 * The lifecycle actions to offer for a tenant, by its status label. The API
 * refuses both on the platform's own tenant and on a deleted one.
 */
export function tenantLifecycleActions(slug: string | undefined, status: string): TenantLifecycleAction[] {
  if (slug === 'system' || status === 'Deleted' || status === 'Unknown') return [];
  if (status === 'Suspended') return ['activate'];
  if (status === 'Active' || status === 'Trial') return ['suspend'];
  return ['activate', 'suspend'];
}
