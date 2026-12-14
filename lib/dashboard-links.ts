export type DashboardPortal = 'system' | 'ministry';

/** Our page for each kind of action the dashboard API offers. */
const PAGES: Record<DashboardPortal, Array<[RegExp, string]>> = {
  system: [
    [/TENANT$/, '/system/tenants'],
    [/USER$/, '/system/platform-users'],
    [/AUDIT$/, '/system/audit-logs'],
    [/(SUBSCRIPTION|INVOICE|PAYMENT_METHOD)$|^RETRY_PAYMENT$/, '/system/tenant-subscriptions'],
    [/(SECURITY|MFA)$/, '/system/mfa-security'],
    [/(MESSAGE|CAMPAIGN)$/, '/system/communication'],
  ],
  ministry: [
    [/USER$/, '/ministry/users'],
    [/CAMPUS$/, '/ministry/settings'],
    [/(SUBSCRIPTION|INVOICE|PAYMENT_METHOD)$|^RETRY_PAYMENT$/, '/ministry/subscription-history'],
    [/^CREATE_DONATION$/, '/ministry/checkout-links'],
    [/(DONATION|RECEIPT)$|^VIEW_PAYMENT$/, '/ministry/donations'],
    [/FUND$/, '/ministry/finance'],
    [/EVENT$/, '/ministry/events'],
    [/CAMPAIGN$/, '/ministry/notification-campaigns'],
    [/MESSAGE$/, '/ministry/communication'],
    [/(SECURITY|MFA)$/, '/ministry/security/mfa'],
    [/AUDIT$/, '/ministry/audit-logs'],
    [/PROFILE$/, '/ministry/my-account'],
  ],
};

/** The API names pages by the addresses of its own reference app. */
const ADDRESSES: Record<DashboardPortal, Array<[string, string]>> = {
  system: [
    ['/system/tenants', 'MANAGE_TENANT'],
    ['/system/users', 'MANAGE_USER'],
    ['/system/audit', 'VIEW_AUDIT'],
    ['/system/subscriptions', 'MANAGE_SUBSCRIPTION'],
    ['/self/security', 'MANAGE_SECURITY'],
  ],
  ministry: [
    ['/tenant/users', 'MANAGE_USER'],
    ['/tenant/campuses', 'MANAGE_CAMPUS'],
    ['/tenant/subscription', 'MANAGE_SUBSCRIPTION'],
    ['/tenant/invoices', 'VIEW_INVOICE'],
    ['/tenant/donations', 'VIEW_DONATION'],
    ['/tenant/funds', 'MANAGE_FUND'],
    ['/tenant/events', 'MANAGE_EVENT'],
    ['/tenant/notifications', 'VIEW_MESSAGE'],
    ['/self/security', 'MANAGE_SECURITY'],
    ['/tenant/settings', 'VIEW_PROFILE'],
  ],
};

/**
 * Where a dashboard action or alert leads here, from its type or else the
 * address the API gives. Null when there is no matching page.
 */
export function dashboardLink(portal: DashboardPortal, type?: string, route?: string): string | null {
  const kind = type || ADDRESSES[portal].find(([address]) => route?.startsWith(address))?.[1];
  if (!kind) return null;
  return PAGES[portal].find(([pattern]) => pattern.test(kind))?.[1] ?? null;
}
