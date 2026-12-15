/**
 * Church staff are the accounts a church admin invites with a role other than
 * administrator. The API admits them to a few of the church portal's pages, and
 * this decides which ones to offer.
 */
const ADMIN_ROLES = ['TENANT_OWNER', 'TENANT_ADMIN'];
const STAFF_ROLES = ['TENANT_MANAGER', 'TENANT_SUPPORT', 'TENANT_AUDITOR', 'TENANT_STAFF'];
// The API does not admit auditors to event registrations or visitor follow-ups.
const VISITOR_CARE_ROLES = ['TENANT_MANAGER', 'TENANT_SUPPORT'];
const MEMBER_ROLES = ['CUSTOMER', 'CUSTOMER_GUEST', 'GUEST', 'MEMBER'];

function holds(roles: string[], wanted: string[]): boolean {
  return roles.some((role) => wanted.includes(role.toUpperCase().replace(/^ROLE_/, '')));
}

/** True for an account that holds member roles and nothing else. */
export function isMemberOnly(roles: string[]): boolean {
  return roles.length > 0 && roles.every((role) => holds([role], MEMBER_ROLES));
}

/** True when every role is a member's or a church's, none the platform's. */
export function isChurchOrMemberOnly(roles: string[]): boolean {
  const notPlatform = [...MEMBER_ROLES, ...ADMIN_ROLES, ...STAFF_ROLES];
  return roles.length > 0 && roles.every((role) => holds([role], notPlatform));
}

export function isChurchStaff(roles: string[]): boolean {
  return holds(roles, STAFF_ROLES) && !holds(roles, ADMIN_ROLES);
}

export function staffPages(roles: string[]): string[] {
  const visitorCare = holds(roles, VISITOR_CARE_ROLES)
    ? ['/ministry/event-sign-ups', '/ministry/visitor-follow-ups']
    : [];
  return [
    '/ministry/dashboard',
    ...visitorCare,
    '/ministry/messages',
    '/ministry/notifications',
    '/ministry/my-account',
  ];
}

export function staffMayOpen(roles: string[], pathname: string): boolean {
  return staffPages(roles).some((page) => pathname === page || pathname.startsWith(`${page}/`));
}

export const PLATFORM_SIGN_IN_REFUSAL =
  'Only the Go Worship team signs in on go-worship.com. Sign in on your church’s own web address, such as yourchurch.go-worship.com.';

export function isChurchAdmin(roles: string[]): boolean {
  return holds(roles, ADMIN_ROLES);
}

/**
 * The platform's address is for the platform's own people. A church administrator
 * is let in only where the caller says so: the first sign-in that replaces a
 * temporary password, and a sign-in that arrives to set up a custom domain.
 */
export function maySignInOnPlatform(roles: string[], churchAdminAllowed = false): boolean {
  return roles.some((role) => /^(ROLE_)?(SUPER_)?SYSTEM_/i.test(role)) || (churchAdminAllowed && isChurchAdmin(roles));
}
