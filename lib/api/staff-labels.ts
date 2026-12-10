/** Platform role codes, most senior first, with the name shown for each. */
const ROLE_LABELS: Record<string, string> = {
  SUPER_SYSTEM_ADMIN: 'Super Admin',
  SYSTEM_SUPER_ADMIN: 'Super Admin',
  SUPER_ADMIN: 'Super Admin',
  SYSTEM_ADMIN: 'Admin',
  SYSTEM_SUPPORT: 'Support',
  SYSTEM_AUDITOR: 'Auditor',
};

export function roleLabel(code: string): string {
  return ROLE_LABELS[code.toUpperCase()] ?? code;
}

/** The most senior role held. A user type of `SYSTEM` says staff, not which role. */
export function staffRoleLabel(roleCodes: string[], userType: string): string {
  const held = new Set(roleCodes.map((code) => code.toUpperCase()));
  const senior = Object.keys(ROLE_LABELS).find((code) => held.has(code));
  if (senior) return ROLE_LABELS[senior];
  return roleCodes[0] ?? ROLE_LABELS[userType.toUpperCase()] ?? 'Staff';
}

export type StaffStatus = 'Active' | 'Invited' | 'Inactive';

export function staffStatusLabel(status: string): StaffStatus {
  const value = status.toUpperCase();
  if (value === 'ACTIVE') return 'Active';
  return value === 'PENDING_PASSWORD_RESET' ? 'Invited' : 'Inactive';
}
