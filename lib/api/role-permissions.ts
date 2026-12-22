/** The API only saves active permissions that share the role's authority scope. */
export function assignablePermissions<P extends { active?: boolean; authorityScope?: string }>(
  permissions: P[],
  roleScope: string | undefined
): P[] {
  return permissions.filter((p) => p.active !== false && p.authorityScope === roleScope);
}

/** The permission ids in a role's permission response, which the API returns as a list or as an object holding one. */
export function permissionIdsOf(response: unknown): Set<string> {
  const ids = new Set<string>();
  const add = (entry: unknown) => {
    if (typeof entry === 'string') {
      if (entry) ids.add(entry);
    } else if (entry && typeof entry === 'object') {
      const { id, code } = entry as Record<string, unknown>;
      const value = String(id ?? code ?? '');
      if (value) ids.add(value);
    }
  };
  if (Array.isArray(response)) {
    response.forEach(add);
  } else if (response && typeof response === 'object') {
    const { permissions, permissionIds } = response as Record<string, unknown>;
    const list = permissions ?? permissionIds;
    if (Array.isArray(list)) list.forEach(add);
  }
  return ids;
}

/** Whether a role holds exactly the intended permissions, looking only at the ids that can be assigned. */
export function holdsExactly(held: Set<string>, intended: string[], assignable: string[]): boolean {
  const allowed = new Set(assignable);
  const heldHere = [...held].filter((id) => allowed.has(id));
  const wanted = new Set(intended);
  return heldHere.length === wanted.size && heldHere.every((id) => wanted.has(id));
}
