/** The API only saves active permissions that share the role's authority scope. */
export function assignablePermissions<P extends { active?: boolean; authorityScope?: string }>(
  permissions: P[],
  roleScope: string | undefined
): P[] {
  return permissions.filter((p) => p.active !== false && p.authorityScope === roleScope);
}
