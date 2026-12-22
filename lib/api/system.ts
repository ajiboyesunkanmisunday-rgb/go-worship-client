/**
 * System-Owner portal API helpers (Bearer via /bff/gw).
 *
 * Provisioning calls are MFA-gated by the backend:
 *  - 200 {ok:false, code:"MFA_REQUIRED", ...}  → step-up challenge (use StepUpMfaDialog)
 *  - 403 {code:"MFA_ENROLLMENT_REQUIRED", ...}  → admin must enrol MFA first
 *
 * Endpoints (SO-006…009 from the Postman collection):
 *   POST /system/tenants/indirect   — provision tenant + first admin via invite email (QA v2.0 SO-009; path confirmed indirect, not /provision)
 *   POST /system/users/provision    — provision SO platform user
 *   GET  /system/users              — platform user list (confirmed from live DO HAR)
 *   GET  /system/billing/plans      — billing plan list (confirmed from live DO HAR)
 *
 * Response parsing:
 *   Dashboard endpoints return a wrapper (PageResponse / table format). `fieldOf` +
 *   `findTableRows` extract data resiliently from any nesting or field-name variant.
 */

import { api } from './client';
import { announceSiteChange } from './site-changed';
import { joinedPage } from './joined-page';
import { installedCopy } from './library-copy';
import { roleLabel, staffRoleLabel, staffStatusLabel, type StaffStatus } from './staff-labels';
import type { StepUpMfaChallengeResponse } from './auth';

/* -------- Resilient response helpers -------- */

type R = Record<string, unknown>;

/** Read the first truthy value from obj[keys[0]], obj[keys[1]], … */
function fieldOf(obj: R, keys: string[], fallback = ''): string {
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && v !== '') return String(v);
  }
  return fallback;
}

/**
 * Find the first array in `data`, trying hint-derived paths before generic
 * pagination wrappers. Handles both flat arrays and deeply nested responses.
 */
function findTableRows(data: unknown, ...hints: string[]): R[] {
  if (Array.isArray(data)) return data as R[];
  if (!data || typeof data !== 'object') return [];
  const d = data as R;

  for (const hint of hints) {
    for (const key of [`${hint}s`, hint, `${hint}List`]) {
      const v = d[key];
      if (Array.isArray(v)) return v as R[];
    }
  }
  for (const w of ['content', 'data', 'items', 'results', 'rows', 'list', 'records']) {
    const v = d[w];
    if (Array.isArray(v)) return v as R[];
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const nested = findTableRows(v, ...hints);
      if (nested.length) return nested;
    }
  }
  return [];
}

/** An API status such as TRIAL or DEACTIVATED, as a label. */
export function statusLabel(raw: string): string {
  if (!raw) return 'Unknown';
  const words = raw.replace(/_/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function fmtDate(iso: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: '2-digit', year: 'numeric',
    });
  } catch {
    return iso;
  }
}

/* -------- System tenant list -------- */

export type SystemTenant = {
  id: string;
  name: string;
  domain: string;
  status: string;
  plan: string;
  members: number;
  createdAt: string;
  /** `createdAt` as the server sent it, for sorting. */
  createdAtIso?: string;
  email?: string;
  phone?: string;
  slug?: string;
  lastActive?: string;
  adminUsers?: number;
  totalGiving?: string;
};

function mapTenant(row: R): SystemTenant {
  const id = fieldOf(row, ['id', 'tenantId', 'slug']);
  const name = fieldOf(row, ['legalName', 'name', 'tenantName', 'displayName', 'organizationName']);
  const slug = fieldOf(row, ['slug', 'tenantSlug', 'shortName']);
  const subDomain = fieldOf(row, ['subDomain', 'subdomain']);
  const customDomain = fieldOf(row, ['customDomain', 'domain', 'hostname']);
  const domain = customDomain || (subDomain ? `${subDomain}.go-worship.com` : `${slug}.go-worship.com`);
  const status = statusLabel(fieldOf(row, ['status', 'tenantStatus', 'accountStatus']));
  const plan = fieldOf(row, ['planName', 'plan', 'subscriptionPlan', 'subscription', 'tier']);
  const members = Number(fieldOf(row, ['memberCount', 'members', 'totalMembers', 'userCount']) || 0);
  const createdAtIso = fieldOf(row, ['createdAt', 'registeredAt', 'joinedAt', 'createdDate']) || undefined;
  const createdAt = fmtDate(createdAtIso ?? '');
  const email = fieldOf(row, ['email', 'billingEmail', 'adminEmail', 'contactEmail']) || undefined;
  const phone = fieldOf(row, ['phone', 'phoneNumber', 'contactPhone']) || undefined;
  const lastActive = fmtDate(fieldOf(row, ['lastActive', 'lastActiveAt', 'lastSeen', 'updatedAt'])) || undefined;
  const adminUsers = Number(fieldOf(row, ['adminUsers', 'adminCount', 'adminUserCount'])) || undefined;
  const rawGiving = fieldOf(row, ['totalGiving', 'givingVolume', 'totalRevenue', 'givingTotal']);
  const totalGiving = rawGiving ? (rawGiving.startsWith('$') ? rawGiving : `$${Number(rawGiving).toLocaleString()}`) : undefined;
  return { id, name, domain, status, plan, members, createdAt, createdAtIso, email, phone, slug: slug || undefined, lastActive, adminUsers, totalGiving };
}

export async function getSystemTenants(page = 0, size = 25): Promise<SystemTenant[]> {
  const data = await api.get<unknown>(`/system/tenants?page=${page}&size=${size}&sort=name,asc`);
  const rows = findTableRows(data, 'tenant');
  return rows.map(mapTenant).filter((t) => t.name);
}

/** Every tenant, read a page at a time. */
export async function getAllSystemTenants(): Promise<SystemTenant[]> {
  const size = 100;
  const all: R[] = [];
  for (let page = 0; ; page++) {
    const rows = findTableRows(await api.get<unknown>(`/system/tenants?page=${page}&size=${size}&sort=name,asc`), 'tenant');
    all.push(...rows);
    if (rows.length < size) break;
  }
  return all.map(mapTenant).filter((t) => t.name);
}

export async function getSystemTenant(id: string): Promise<SystemTenant> {
  const data = await api.get<R>(`/system/tenants/${encodeURIComponent(id)}/management`);
  return mapTenant((data['tenant'] ?? data) as R);
}

export type SystemTenantManagementResponse = {
  tenant: {
    id: string;
    name: string;
    shortName?: string;
    legalName?: string;
    slug: string;
    status: string;
    billingEmail?: string;
    active: boolean;
    customDomain?: string;
    customDomainVerified: boolean;
    subDomain?: string;
    countryCode?: string;
    currency?: string;
    lastActivityAt?: string;
    createdAt?: string;
    updatedAt?: string;
  };
  administrator: {
    id: string;
    email: string;
    displayName?: string;
    status: string;
    firstLoginRequired: boolean;
  } | null;
  canReissueInvitation: boolean;
  reissueUnavailableReason?: string | null;
};

/** GET /system/tenants/management — number of tenants, optionally only those with one status. */
export async function getSystemTenantCount(status?: 'ACTIVE' | 'TRIAL'): Promise<number> {
  const params = new URLSearchParams({ page: '0', size: '1' });
  if (status) params.set('status', status);
  const data = await api.get<{ totalElements: number }>(`/system/tenants/management?${params.toString()}`);
  return data.totalElements;
}

/** GET /system/tenants/{tenantId}/management */
export const getSystemTenantManagement = (tenantId: string) =>
  api.get<SystemTenantManagementResponse>(`/system/tenants/${encodeURIComponent(tenantId)}/management`);

/** POST /system/tenants/{tenantId}/first-login-invitation/reissue */
export const reissueSystemTenantInvitation = (tenantId: string) =>
  api.post<unknown>(`/system/tenants/${encodeURIComponent(tenantId)}/first-login-invitation/reissue`);

/* -------- System user list -------- */

export type SystemUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  roles: string[];
  roleCodes: string[];
  status: StaffStatus;
  lastLogin: string;
  createdAt: string;
  username: string;
  updatedAt: string;
  createdBy: string;
  locked?: boolean;
  mfaEnabled?: boolean;
  mfaMethod: string;
  passwordChangeRequired?: boolean;
};

function mapUser(row: R, roleCodes: string[]): SystemUser {
  return {
    id: fieldOf(row, ['id', 'userId']),
    name: fieldOf(row, ['displayName', 'fullName', 'name', 'username']),
    email: fieldOf(row, ['email', 'emailAddress', 'username']),
    role: staffRoleLabel(roleCodes, fieldOf(row, ['userType'])),
    roles: roleCodes.map(roleLabel),
    roleCodes,
    status: staffStatusLabel(fieldOf(row, ['status', 'accountStatus', 'userStatus'])),
    lastLogin: fmtDate(fieldOf(row, ['lastLoginAt', 'lastLogin', 'lastActivity', 'lastSeen'])),
    createdAt: fmtDate(fieldOf(row, ['createdAt', 'createdDate', 'registeredAt'])),
    username: fieldOf(row, ['username']),
    updatedAt: fmtDate(fieldOf(row, ['updatedAt'])),
    createdBy: fieldOf(row, ['createdBy']),
    locked: typeof row.accountNonLocked === 'boolean' ? !row.accountNonLocked : undefined,
    mfaEnabled: typeof row.mfaEnabled === 'boolean' ? row.mfaEnabled : undefined,
    mfaMethod: fieldOf(row, ['mfaPreferredMethod']),
    passwordChangeRequired: typeof row.forcePasswordChange === 'boolean' ? row.forcePasswordChange : undefined,
  };
}

/** User records carry no role, so each user's role ids are read and named. */
async function withRoles(rows: R[]): Promise<SystemUser[]> {
  // Someone allowed to see users but not roles still gets the list.
  const roles = await getSystemRoles().catch(() => []);
  const codeById = new Map(roles.map((role) => [role.id, role.code]));
  return Promise.all(
    rows.map(async (row) => {
      const id = encodeURIComponent(fieldOf(row, ['id', 'userId']));
      const roleIds = roles.length
        ? await api.get<string[]>(`/system/users/${id}/roles`).catch(() => [])
        : [];
      return mapUser(row, roleIds.flatMap((roleId) => codeById.get(roleId) ?? []));
    })
  );
}

export async function getSystemUsers(): Promise<SystemUser[]> {
  const data = await api.get<unknown>('/system/users');
  const users = await withRoles(findTableRows(data, 'user'));
  return users.filter((u) => u.name || u.email);
}

/* -------- Tenant provisioning -------- */

export type ProvisionTenantPayload = {
  tenant: {
    name: string;
    shortName?: string;
    slug?: string;
    legalName?: string;
    billingEmail?: string;
    /** Bare label for a hosted subdomain, e.g. "rccgros" → rccgros.go-worship.com. */
    subDomain?: string;
    /** Full custom domain, e.g. "worship.rccg.org". */
    customDomain?: string;
    countryCode: string;
    currency: string;
  };
  adminEmail: string;
  adminDisplayName: string;
  phone?: string;
};

export const provisionTenant = (payload: ProvisionTenantPayload) =>
  api.post<unknown>('/system/tenants/indirect', payload);

export type UpdateTenantPayload = {
  name?: string;
  tenantUrl?: string;
  email?: string;
  phone?: string;
  plan?: string;
  memberCount?: number;
  [key: string]: unknown;
};

/* -------- Platform user provisioning -------- */

// Valid values per backend services.ts inviteStaff signature.
export type SystemUserType = 'SYSTEM' | 'SYSTEM_ADMIN';

export type ProvisionSystemUserPayload = {
  email: string;
  username: string;
  displayName: string;
  userType: SystemUserType;
  roleCodes: string[];
  sendInviteEmail?: boolean;
};

export const provisionSystemUser = (payload: ProvisionSystemUserPayload) =>
  api.post<unknown>('/system/users/provision', payload);

/** GET /system/users/{userId} */
export async function getSystemUser(userId: string): Promise<SystemUser> {
  const row = await api.get<R>(`/system/users/${encodeURIComponent(userId)}`);
  const [user] = await withRoles([row]);
  return user;
}

/* -------- System Tenant Lifecycle Actions (/system/tenants/{tenantId}/*) ---- */

export type TenantActionResponse = {
  ok?: boolean;
  code?: string;
  message?: string;
  serverTime?: string;
  data?: Record<string, unknown>;
};

/** PATCH /system/tenants/{tenantId}/suspend */
export const suspendSystemTenant = (tenantId: string, reason?: string) =>
  api.patch<TenantActionResponse>(
    `/system/tenants/${encodeURIComponent(tenantId)}/suspend${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`
  );

/** PATCH /system/tenants/{tenantId}/activate */
export const activateSystemTenant = (tenantId: string) =>
  api.patch<TenantActionResponse>(`/system/tenants/${encodeURIComponent(tenantId)}/activate`);

/* -------- System Payment Gateways (/system/payment-gateways) --------------- */

export type SystemPaymentGateway = {
  id?: string;
  gatewayType?: string;
  environment?: string;
  displayName?: string;
  capabilities?: string[];
  active?: boolean;
  platformDefault?: boolean;
};

export type GatewayRuntimeStatus = {
  environment: string;
  deploymentDefault: string;
  configuredEnvironments: string[];
};

export type CreatePaymentGatewayPayload = {
  gatewayType: string;
  environment?: string;
  displayName?: string;
  capabilities?: string[];
  active?: boolean;
  platformDefault?: boolean;
};

/** GET /system/payment-gateways */
export async function getSystemPaymentGateways(): Promise<SystemPaymentGateway[]> {
  const data = await api.get<unknown>('/system/payment-gateways');
  return Array.isArray(data) ? (data as SystemPaymentGateway[]) : [];
}

/** POST /system/payment-gateways */
export const createSystemPaymentGateway = (payload: CreatePaymentGatewayPayload) =>
  api.post<SystemPaymentGateway>('/system/payment-gateways', payload);

/** PATCH /system/payment-gateways/{providerId}/active */
export const setSystemPaymentGatewayActive = (providerId: string, active: boolean) =>
  api.patch<SystemPaymentGateway>(
    `/system/payment-gateways/${encodeURIComponent(providerId)}/active?active=${active}`
  );

/* -------- System Branding (/system/branding) -------------------------------- */

export type SystemBrandingFull = {
  id?: string;
  domain?: string;
  title?: string;
  name?: string;
  shortName?: string;
  windowTitle?: string;
  status?: string;
  themeMode?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  surfaceColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  borderColor?: string;
  successColor?: string;
  warningColor?: string;
  errorColor?: string;
  primaryFont?: string;
  secondaryFont?: string;
  tagline?: string;
  description?: string;
  homeUrl?: string;
  supportEmail?: string;
  supportUrl?: string;
  termsUrl?: string;
  privacyUrl?: string;
  docsUrl?: string;
  twitterHandle?: string;
  phone?: string;
  address?: string;
  socialLinks?: string;
  acceptEnquiries?: boolean;
  assets?: SystemBrandingAsset[];
  updatedAt?: string;
};

export type SystemBrandingAsset = {
  id?: string;
  category?: string;
  fileName?: string;
  contentType?: string;
  contentLength?: number;
  checksum?: string;
  url?: string;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export const BRANDING_TEXT_FIELDS = [
  'title', 'name', 'shortName', 'windowTitle', 'tagline', 'supportEmail',
  'primaryColor', 'secondaryColor', 'accentColor', 'backgroundColor', 'surfaceColor',
  'textColor', 'mutedTextColor', 'borderColor', 'successColor', 'warningColor', 'errorColor',
  'primaryFont', 'secondaryFont', 'homeUrl', 'supportUrl', 'termsUrl', 'privacyUrl', 'docsUrl',
  'twitterHandle', 'description',
] as const;

/** PUT body: only these fields are accepted; blank text is sent as null. */
export type SystemBrandingUpdatePayload = {
  [K in (typeof BRANDING_TEXT_FIELDS)[number]]: string | null;
} & { status: string; themeMode: string };

/** The PUT replaces the whole record, so the body is built from every field of it. */
export function toBrandingUpdate(record: SystemBrandingFull): SystemBrandingUpdatePayload {
  const text = Object.fromEntries(
    BRANDING_TEXT_FIELDS.map((field) => [field, String(record[field] ?? '').trim() || null]),
  ) as Omit<SystemBrandingUpdatePayload, 'status' | 'themeMode'>;
  return { ...text, status: record.status ?? 'DRAFT', themeMode: record.themeMode ?? 'LIGHT' } as SystemBrandingUpdatePayload;
}

export type AccountPublicProfile = {
  headline: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  social: Record<string, string>;
  enquiriesEnabled: boolean;
};

/** GET /in-app/communications/account-profile */
export const getAccountPublicProfile = () =>
  api.get<AccountPublicProfile>('/in-app/communications/account-profile');

/** PUT /in-app/communications/account-profile */
export const updateAccountPublicProfile = (profile: AccountPublicProfile) =>
  api.put<AccountPublicProfile | StepUpMfaChallengeResponse>('/in-app/communications/account-profile', profile);

/** GET /system/branding */
export const getSystemBranding = () =>
  api.get<SystemBrandingFull>('/system/branding');

/** PUT /system/branding */
export const updateSystemBranding = (payload: SystemBrandingUpdatePayload) =>
  api.put<SystemBrandingFull>('/system/branding', payload);

/** DELETE /system/branding */
export const deleteSystemBranding = () =>
  api.del<SystemBrandingFull>('/system/branding');

/** POST /system/branding/activate */
export const activateSystemBranding = () =>
  api.post<SystemBrandingFull>('/system/branding/activate');

/** GET /system/branding/assets */
export async function getSystemBrandingAssets(): Promise<SystemBrandingAsset[]> {
  const data = await api.get<unknown>('/system/branding/assets');
  return Array.isArray(data) ? (data as SystemBrandingAsset[]) : [];
}

/** POST /system/branding/assets/{category} (multipart) */
export async function uploadSystemBrandingAsset(
  category: string,
  file: File,
): Promise<SystemBrandingAsset | StepUpMfaChallengeResponse> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(`/bff/gw/system/branding/assets/${encodeURIComponent(category)}`, {
    method: 'POST',
    body: fd,
    credentials: 'include',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error((body as Record<string, unknown>)?.message as string || `Upload failed (${res.status})`);
  }
  announceSiteChange(res);
  return res.json() as Promise<SystemBrandingAsset | StepUpMfaChallengeResponse>;
}

/** DELETE /system/branding/assets/{assetId} */
export const deleteSystemBrandingAsset = (assetId: string) =>
  api.del<unknown>(`/system/branding/assets/${encodeURIComponent(assetId)}`);

/* -------- System Tenant Payment Gateways (/system/tenants/{tenantId}/payment-gateways) */

export type TenantPaymentGatewayAssignment = {
  id?: string;
  tenantId?: string;
  providerId?: string;
  gatewayType?: string;
  environment?: string;
  displayName?: string;
  active?: boolean;
  primaryGateway?: boolean;
  allowCustomerCheckout?: boolean;
  allowSubscriptionBilling?: boolean;
  notes?: string;
};

export type AssignTenantGatewaysPayload = {
  gatewayCodes: string[];
  primaryGatewayCode?: string;
  allowCustomerCheckout?: boolean;
  allowSubscriptionBilling?: boolean;
  notes?: string;
};

/** GET /system/tenants/{tenantId}/payment-gateways */
export async function getSystemTenantPaymentGateways(tenantId: string): Promise<TenantPaymentGatewayAssignment[]> {
  const data = await api.get<unknown>(`/system/tenants/${encodeURIComponent(tenantId)}/payment-gateways`);
  return Array.isArray(data) ? (data as TenantPaymentGatewayAssignment[]) : [];
}

/* -------- System Subscriptions (/system/subscriptions) --------------------- */

export type SystemSubscription = {
  id?: string;
  tenantId?: string;
  planId?: string;
  planCode?: string;
  planName?: string;
  status?: string;
  inTrial?: boolean;
  autoRenewEnabled?: boolean;
  trialStartedAt?: string;
  trialEndsAt?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  nextBillingAt?: string;
  pastDueAt?: string;
  gracePeriodEndsAt?: string;
  suspendedAt?: string;
  expiredAt?: string;
  canceledAt?: string;
};

export type SystemSubscriptionsPagedResponse = {
  totalElements?: number;
  totalPages?: number;
  first?: boolean;
  last?: boolean;
  numberOfElements?: number;
  size?: number;
  number?: number;
  empty?: boolean;
  content?: SystemSubscription[];
};

const SUBSCRIPTION_STATUSES = ['ACTIVE', 'TRIALING', 'PAST_DUE', 'SUSPENDED', 'EXPIRED', 'CANCELED'];

const getSubscriptionsWithStatus = (page: number, size: number, status: string) => {
  const params = new URLSearchParams({ page: String(page), size: String(size), status });
  return api.get<SystemSubscriptionsPagedResponse>(`/system/subscriptions?${params.toString()}`);
};

/**
 * GET /system/subscriptions (paginated). The API returns nothing unless a status
 * is named, so a call without one asks for each status and joins the answers.
 */
export const getSystemSubscriptions = async (
  page = 0,
  size = 20,
  status?: string
): Promise<SystemSubscriptionsPagedResponse> => {
  if (status) return getSubscriptionsWithStatus(page, size, status);
  const lists = await Promise.all(
    SUBSCRIPTION_STATUSES.map((s) => getSubscriptionsWithStatus(0, (page + 1) * size, s))
  );
  return joinedPage(lists, page, size);
};

/** Subscriptions of every status, up to `perStatus` of each, and how many there are of each. */
export const getSystemSubscriptionOverview = async (perStatus = 200) => {
  const pages = await Promise.all(SUBSCRIPTION_STATUSES.map((s) => getSubscriptionsWithStatus(0, perStatus, s)));
  const byStatus: Record<string, number> = {};
  SUBSCRIPTION_STATUSES.forEach((status, i) => {
    byStatus[status] = pages[i].totalElements ?? 0;
  });
  return {
    subscriptions: pages.flatMap((page) => page.content ?? []),
    total: Object.values(byStatus).reduce((sum, n) => sum + n, 0),
    byStatus,
  };
};

/** One invoice from GET /system/subscriptions/history. */
export type SystemInvoice = {
  id?: string;
  tenantId?: string;
  invoiceNumber?: string;
  planName?: string;
  planNameSnapshot?: string;
  status?: string;
  subtotal?: number;
  taxAmount?: number;
  amount?: number;
  amountPaid?: number;
  balanceDue?: number;
  currency?: string;
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  issuedAt?: string;
  dueAt?: string;
  paidAt?: string;
  createdAt?: string;
};

const INVOICE_PAGE_SIZE = 100;
const INVOICE_PAGE_LIMIT = 5;

/** Invoices of every church, up to 500, and how many exist. */
export const getSystemInvoiceHistory = async (): Promise<{ invoices: SystemInvoice[]; total: number }> => {
  const invoices: SystemInvoice[] = [];
  let total = 0;
  for (let page = 0; page < INVOICE_PAGE_LIMIT; page++) {
    const params = new URLSearchParams({ page: String(page), size: String(INVOICE_PAGE_SIZE) });
    const reply = await api.get<{ content?: SystemInvoice[]; totalElements?: number; last?: boolean } | SystemInvoice[]>(
      `/system/subscriptions/history?${params.toString()}`
    );
    const rows = Array.isArray(reply) ? reply : (reply.content ?? []);
    invoices.push(...rows);
    total = Array.isArray(reply) ? invoices.length : (reply.totalElements ?? invoices.length);
    if (Array.isArray(reply) || reply.last !== false || rows.length === 0) break;
  }
  return { invoices, total };
};

/** GET /system/subscriptions/tenant/{tenantId} */
export const getSystemTenantSubscription = (tenantId: string) =>
  api.get<SystemSubscription>(`/system/subscriptions/tenant/${encodeURIComponent(tenantId)}`);

/** GET /system/subscriptions/tenant/{tenantId}/lifecycle */
export const getSystemTenantSubscriptionLifecycle = (tenantId: string) =>
  api.get<Record<string, unknown>>(`/system/subscriptions/tenant/${encodeURIComponent(tenantId)}/lifecycle`);

/* -------- System Audit (/system/audit) ------------------------------------ */

export type SystemAuditEvent = {
  id?: string;
  createdAt?: string;
  tenantId?: string;
  actorType?: string;
  userId?: string;
  username?: string;
  roles?: string[];
  action?: string;
  resourceType?: string;
  resourceId?: string;
  outcome?: string;
  summary?: string;
  ipAddress?: string;
  userAgent?: string;
  traceId?: string;
};

/*
 * The full audit list (/audit/events/recent) and its CSV export are not requested.
 * The API stores each answer to them as a new audit record, so the records grow
 * until loading them runs the server out of memory.
 */

/* -------- System Billing Plans (/system/billing/plans) ------------------- */

export type SystemBillingPlan = {
  id?: string;
  planId?: string;
  code?: string;
  name?: string;
  description?: string;
  price?: number;
  currency?: string;
  billingCycle?: string;
  trialPeriodDays?: number;
  maxUsers?: number;
  maxCampuses?: number;
  features?: string[];
  active?: boolean;
  publicPlan?: boolean;
  createdAt?: string;
};

export type BillingPlanPayload = {
  code: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  billingCycle: string;
  trialPeriodDays: number;
  maxUsers: number | null;
  maxCampuses: number | null;
  active: boolean;
  publicPlan: boolean;
};

/** GET /system/billing/plans */
export async function getSystemBillingPlans(): Promise<SystemBillingPlan[]> {
  const data = await api.get<unknown>('/system/billing/plans');
  return Array.isArray(data) ? (data as SystemBillingPlan[]) : [];
}

/** POST /system/billing/plans */
export const createSystemBillingPlan = (payload: BillingPlanPayload) =>
  api.post<SystemBillingPlan>('/system/billing/plans', payload);

/** GET /system/billing/plans/{planId} */
export const getSystemBillingPlan = (planId: string) =>
  api.get<SystemBillingPlan>(`/system/billing/plans/${encodeURIComponent(planId)}`);

/** PUT /system/billing/plans/{planId} */
export const updateSystemBillingPlan = (planId: string, payload: Partial<BillingPlanPayload>) =>
  api.put<SystemBillingPlan>(`/system/billing/plans/${encodeURIComponent(planId)}`, payload);

/** DELETE /system/billing/plans/{planId} — retires the plan from the catalog. */
export const deleteSystemBillingPlan = (planId: string) =>
  api.del<unknown>(`/system/billing/plans/${encodeURIComponent(planId)}`);

/* -------- System Roles (/system/roles) ------------------------------------ */

export type SystemRole = {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  active?: boolean;
  authorityScope?: string;
  authority?: string;
  roleType?: string;
  priority?: number;
  defaultForNewUsers?: boolean;
};

export type SystemRolePayload = {
  code: string;
  name: string;
  description?: string;
  authority?: string;
  authorityScope: string;
  roleType: string;
  priority?: number;
  defaultForNewUsers?: boolean;
  active?: boolean;
};

/** Label for the `active` flag of a role or permission. */
export function activeLabel(active: boolean | undefined): string {
  if (active === undefined) return '—';
  return active ? 'Active' : 'Inactive';
}

/** GET /system/roles */
export async function getSystemRoles(): Promise<SystemRole[]> {
  const data = await api.get<unknown>('/system/roles');
  return Array.isArray(data) ? (data as SystemRole[]) : [];
}

/** GET /system/roles/{id} */
export const getSystemRole = (id: string) =>
  api.get<SystemRole>(`/system/roles/${encodeURIComponent(id)}`);

/** PUT /system/roles/{id}. The API replaces every field, so send the unchanged ones too. */
export const updateSystemRole = (
  id: string,
  payload: Pick<SystemRole, 'name' | 'description' | 'priority' | 'defaultForNewUsers' | 'active'>
) => api.put<SystemRole>(`/system/roles/${encodeURIComponent(id)}`, payload);

/** GET /system/roles/{id}/permissions */
export const getSystemRolePermissions = (id: string) =>
  api.get<{ permissionIds?: string[]; permissions?: SystemPermission[]; [key: string]: unknown }>(
    `/system/roles/${encodeURIComponent(id)}/permissions`
  );

/** PUT /system/roles/{id}/permissions. Replaces the role's permissions with the ids given. */
export const assignSystemRolePermissions = (id: string, payload: { permissionIds: string[] }) =>
  api.put<unknown>(`/system/roles/${encodeURIComponent(id)}/permissions`, payload);

/* -------- System Permissions (/system/permissions) ----------------------- */

export type SystemPermission = {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  permissionType?: string;
  authorityScope?: string;
  active?: boolean;
  authority?: string;
  resource?: string;
  httpMethod?: string;
  endpointPattern?: string;
};

/** GET /system/permissions */
export async function getSystemPermissions(): Promise<SystemPermission[]> {
  const data = await api.get<unknown>('/system/permissions');
  return Array.isArray(data) ? (data as SystemPermission[]) : [];
}

/** GET /system/permissions/{id} */
export const getSystemPermissionById = (id: string) =>
  api.get<SystemPermission>(`/system/permissions/${encodeURIComponent(id)}`);

/** GET /system/permissions/code/{code} */
export const getSystemPermissionByCode = (code: string) =>
  api.get<SystemPermission>(`/system/permissions/code/${encodeURIComponent(code)}`);

/** GET /system/permissions/type/{type} */
export const getSystemPermissionsByType = (type: string) =>
  api.get<SystemPermission[]>(`/system/permissions/type/${encodeURIComponent(type)}`);

/* -------- System Site Templates (/system/site-templates) --------------- */

/** GET /system/site-templates */
export const getSystemSiteTemplates = (templateType?: string) =>
  api.get<Record<string, unknown>[]>(
    templateType ? `/system/site-templates?templateType=${encodeURIComponent(templateType)}` : '/system/site-templates'
  );

/** GET /system/site-templates/resolved */
export const getResolvedSystemSiteTemplate = (templateType?: string) =>
  api.get<Record<string, unknown>>(
    templateType ? `/system/site-templates/resolved?templateType=${encodeURIComponent(templateType)}` : '/system/site-templates/resolved'
  );

const DEFAULT_SITE_TEMPLATE_CONTENT = {
  schemaVersion: '1.0',
  designTokens: { borderRadius: '0.8rem', contentWidth: '72rem' },
  applicationShell: { navigation: [] },
  views: { home: { hero: {} } },
  responsiveRules: {},
  metadata: {},
};

function buildSiteTemplatePayload(payload: Record<string, unknown>) {
  const { content: rawContent, ...rest } = payload;
  const contentBase = typeof rawContent === 'object' && rawContent !== null
    ? (rawContent as Record<string, unknown>)
    : { ...DEFAULT_SITE_TEMPLATE_CONTENT };
  const content = {
    ...contentBase,
    templateCode: rest.code,
    templateType: rest.templateType,
    schemaVersion: rest.schemaVersion,
  };
  const request = Object.fromEntries(
    Object.entries({ ...rest, content, defaultTemplate: rest.defaultTemplate ?? false })
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const fd = new FormData();
  fd.append('metadata', new Blob([JSON.stringify(request)], { type: 'application/json' }));
  fd.append('content', new Blob([JSON.stringify(content)], { type: 'application/json' }));
  return fd;
}

/** POST /system/site-templates */
export const createSystemSiteTemplate = (payload: Record<string, unknown>) =>
  api.post<Record<string, unknown>>('/system/site-templates', buildSiteTemplatePayload(payload));

/** PUT /system/site-templates/{templateId} */
export const updateSystemSiteTemplate = (templateId: string, payload: Record<string, unknown>) =>
  api.put<Record<string, unknown>>(`/system/site-templates/${encodeURIComponent(templateId)}`, buildSiteTemplatePayload(payload));

/** DELETE /system/site-templates/{templateId} */
export const deleteSystemSiteTemplate = (templateId: string) =>
  api.del<unknown>(`/system/site-templates/${encodeURIComponent(templateId)}`);

/** GET /system/site-templates/{templateId}/content */
export const getSystemSiteTemplateContent = (templateId: string) =>
  api.get<Record<string, unknown>>(`/system/site-templates/${encodeURIComponent(templateId)}/content`);

/** POST /system/site-templates/{templateId}/publish */
export const publishSystemSiteTemplate = (templateId: string, checksum?: string) =>
  api.post<Record<string, unknown>>(
    `/system/site-templates/${encodeURIComponent(templateId)}/publish`,
    { expectedChecksum: checksum, makeDefault: true }
  );

/** POST /system/site-templates/{templateId}/unpublish */
export const unpublishSystemSiteTemplate = (templateId: string) =>
  api.post<Record<string, unknown>>(`/system/site-templates/${encodeURIComponent(templateId)}/unpublish`);

/** POST /system/site-templates/{templateId}/archive */
export const archiveSystemSiteTemplate = (templateId: string) =>
  api.post<Record<string, unknown>>(`/system/site-templates/${encodeURIComponent(templateId)}/archive`);

/* -------- System Audit extended (/system/audit) ----------------------- */

/** GET /system/audit/events/{eventId} */
export const getSystemAuditEventById = (eventId: string) =>
  api.get<SystemAuditEvent>(`/system/audit/events/${encodeURIComponent(eventId)}`);

/** GET /system/audit/payment-gateway-changes/recent */
export async function getSystemAuditPaymentGatewayChanges(): Promise<SystemAuditEvent[]> {
  const data = await api.get<unknown>('/system/audit/payment-gateway-changes/recent');
  return Array.isArray(data) ? (data as SystemAuditEvent[]) : [];
}

/** GET /system/audit/role-permission-changes/recent */
export async function getSystemAuditRolePermissionChanges(): Promise<SystemAuditEvent[]> {
  const data = await api.get<unknown>('/system/audit/role-permission-changes/recent');
  return Array.isArray(data) ? (data as SystemAuditEvent[]) : [];
}

/** GET /system/audit/sensitive-actions/recent */
export async function getSystemAuditSensitiveActions(): Promise<SystemAuditEvent[]> {
  const data = await api.get<unknown>('/system/audit/sensitive-actions/recent');
  return Array.isArray(data) ? (data as SystemAuditEvent[]) : [];
}

/* -------- System Payment Gateway Platform Default --------------------- */

/** PATCH /system/payment-gateways/{providerId}/platform-default */
export const setSystemPlatformDefaultGateway = (providerId: string, environment?: string) =>
  api.patch<unknown>(
    `/system/payment-gateways/${encodeURIComponent(providerId)}/platform-default${environment ? `?environment=${encodeURIComponent(environment)}` : ''}`
  );

/** GET /system/payment-gateways/runtime */
export const getSystemPaymentGatewayRuntime = () =>
  api.get<GatewayRuntimeStatus>('/system/payment-gateways/runtime');

/** PATCH /system/payment-gateways/runtime */
export const setSystemPaymentGatewayRuntime = (payload: { expectedEnvironment: string; environment: string }) =>
  api.patch<unknown>('/system/payment-gateways/runtime', payload);

/* -------- System Tenant Domain Reactivation --------------------------- */

/** GET /system/tenants/{tenantId}/custom-domain/reactivation */
export const getSystemTenantDomainReactivation = (tenantId: string) =>
  api.get<Record<string, unknown>>(`/system/tenants/${encodeURIComponent(tenantId)}/custom-domain/reactivation`);

/** POST /system/tenants/{tenantId}/custom-domain/reactivation */
export const approveSystemTenantDomainReactivation = (tenantId: string) =>
  api.post<unknown>(`/system/tenants/${encodeURIComponent(tenantId)}/custom-domain/reactivation`);

/* -------- System Tenant Merchant Account ------------------------------ */

/** GET /system/tenants/{tenantId}/payment-gateways/merchant-account */
export const getSystemTenantMerchantAccount = (tenantId: string) =>
  api.get<Record<string, unknown>>(`/system/tenants/${encodeURIComponent(tenantId)}/payment-gateways/merchant-account`);

/** PATCH /system/tenants/{tenantId}/payment-gateways/merchant-account */
export const updateSystemTenantMerchantAccount = (tenantId: string, payload: Record<string, unknown>) =>
  api.patch<unknown>(`/system/tenants/${encodeURIComponent(tenantId)}/payment-gateways/merchant-account`, payload);

export type TenantTokenizationKeyStatus = {
  environment: string;
  status: string;
  merchantReference: string | null;
  configured: boolean;
  donationsEnabled?: boolean;
  readinessIssues?: string[];
  privateSecretReference?: string | null;
};

export type TenantCredentialStatus = {
  selectedEnvironment: string;
  activeEnvironment: string;
  status: string;
};

const merchantAccountPath = (tenantId: string) =>
  `/system/tenants/${encodeURIComponent(tenantId)}/payment-gateways/merchant-account`;

const environmentQuery = (environment?: string) =>
  environment ? `?environment=${encodeURIComponent(environment)}` : '';

/** GET .../merchant-account/tokenization-key */
export const getSystemTenantTokenizationKey = (tenantId: string, environment?: string) =>
  api.get<TenantTokenizationKeyStatus>(
    `${merchantAccountPath(tenantId)}/tokenization-key${environmentQuery(environment)}`,
  );

/** GET .../merchant-account/credentials/status */
export const getSystemTenantCredentialStatus = (tenantId: string, environment: string) =>
  api.get<TenantCredentialStatus>(
    `${merchantAccountPath(tenantId)}/credentials/status${environmentQuery(environment)}`,
  );

/** POST .../merchant-account/credentials/stage (step 1 of saving dedicated keys) */
export const stageSystemTenantMerchantCredentials = (
  tenantId: string,
  payload: {
    environment: string;
    merchantReference: string;
    privateKey: string;
    queryKey?: string;
    webhookSecret?: string;
  },
) =>
  api.post<{ privateSecretReference: string } | StepUpMfaChallengeResponse>(
    `${merchantAccountPath(tenantId)}/credentials/stage`,
    payload,
  );

/** PATCH .../merchant-account/tokenization-key (step 2 of saving dedicated keys) */
export const saveSystemTenantTokenizationKey = (
  tenantId: string,
  payload: {
    environment: string;
    publicKey: string;
    merchantReference: string;
    privateSecretReference: string;
  },
) => api.patch<unknown>(`${merchantAccountPath(tenantId)}/tokenization-key`, payload);


/* -------- System Communications (/system/communications) --------------- */

/** POST /system/communications */
export const sendSystemCommunication = (payload: Record<string, unknown>) =>
  api.post<unknown>('/system/communications', payload);

export interface SystemSentBatch {
  batchId: string;
  type?: string;
  subject?: string;
  totalRecipients?: number;
  deliveredRecipients?: number;
  readRecipients?: number;
  failedRecipients?: number;
  status?: string;
  createdAt?: string;
}

export interface SystemCommunicationRecipient {
  receiptId?: string;
  recipientTenantId?: string;
  recipientUserId?: string;
  recipientUserType?: string;
  deliveryStatus?: string;
  read?: boolean;
}

/** GET /system/communications/sent */
export async function getSystemCommunicationsSent(): Promise<SystemSentBatch[]> {
  const data = await api.get<unknown>('/system/communications/sent?page=0&size=50');
  if (!Array.isArray(data)) throw new Error('Sent broadcasts could not be loaded.');
  return data as SystemSentBatch[];
}

/** GET /system/communications/sent/{batchId}/recipients */
export async function getSystemCommunicationRecipients(batchId: string): Promise<SystemCommunicationRecipient[]> {
  const data = await api.get<unknown>(`/system/communications/sent/${encodeURIComponent(batchId)}/recipients`);
  if (!Array.isArray(data)) throw new Error('Recipients could not be loaded.');
  return data as SystemCommunicationRecipient[];
}

/** GET /system/communications/targets/tenants */
export const getSystemCommunicationTargets = () =>
  api.get<unknown[]>('/system/communications/targets/tenants');


/* -------- System Template Library (/template-library) ------------------- */

/*
 * The catalog lives at /template-library (root, not /system/template-library).
 * Catalog items (LibraryItem from the reference SPA) carry a `code` identifier
 * and a full `content` block; this layer normalises them to TemplateLibraryItem
 * so the page component does not need to change.
 */

export type TemplateLibraryItem = {
  id?: string;
  templateId?: string;
  name?: string;
  description?: string;
  collection?: string;
  providerType?: string;
  version?: string;
  tags?: string[];
  features?: string[];
  previewImageUrl?: string;
  status?: string;
  installed?: boolean;
  createdAt?: string;
  content?: Record<string, unknown>;
  /** Added to the shared library by an administrator, not part of the built-in collection. */
  uploaded?: boolean;
};

function normalizeLibraryItem(raw: R, fromUpload = false): TemplateLibraryItem {
  const code = String(raw['code'] ?? raw['templateCode'] ?? raw['id'] ?? '');
  const content = (raw['content'] ?? {}) as R;
  const meta = (content['metadata'] ?? {}) as R;
  const audience = String(raw['audience'] ?? meta['audience'] ?? 'TENANT');
  const previewImage = String(meta['previewImage'] ?? raw['previewImageUrl'] ?? '');
  return {
    id: code,
    templateId: String(raw['id'] ?? code),
    name: String(raw['name'] ?? ''),
    description: String(raw['description'] ?? ''),
    collection: String(raw['category'] ?? raw['collection'] ?? (fromUpload ? 'Uploaded' : '')),
    providerType: audience === 'SYSTEM_OWNER' ? 'system' : 'tenant',
    version: String(raw['version'] ?? raw['templateVersion'] ?? '1.0'),
    tags: Array.isArray(raw['tags']) ? (raw['tags'] as string[]) : undefined,
    features: Array.isArray(raw['features']) ? (raw['features'] as string[]) : undefined,
    previewImageUrl: previewImage || undefined,
    status: String(raw['status'] ?? ''),
    installed: Boolean(raw['installed']),
    createdAt: String(raw['addedAt'] ?? meta['libraryAddedAt'] ?? raw['createdAt'] ?? raw['updatedAt'] ?? ''),
    content: raw['content'] ? content : undefined,
    uploaded: fromUpload,
  };
}

/**
 * GET /template-library + /template-library/uploads: the shared designs and the
 * uploaded ones. Churches are not sent uploads marked for the platform only.
 */
export async function getTemplateCatalog(): Promise<TemplateLibraryItem[]> {
  const [catalog, uploads] = await Promise.all([
    api.get<unknown>('/template-library'),
    api.get<unknown>('/template-library/uploads'),
  ]);
  return [
    ...findTableRows(catalog).map((r) => normalizeLibraryItem(r, false)),
    ...findTableRows(uploads).map((r) => normalizeLibraryItem(r, true)),
  ];
}

/** Template codes are unique, at most 80 characters of A-Z, 0-9 and underscore. */
function newTemplateCode(base: string, kind: 'INST' | 'LIB'): string {
  const stem = base.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^[^A-Z]+/, '').slice(0, 49);
  return `${stem || 'TEMPLATE'}_${kind}_${Date.now().toString(36).toUpperCase()}`;
}

/**
 * Install a library template as a new draft site template. The library has no
 * endpoint that reads one item, so the content comes from the list response.
 */
export async function installSystemTemplateLibraryItem(item: TemplateLibraryItem) {
  const { id: code, content } = item;
  if (!code || !content) throw new Error('This template has no content to install.');
  const installCode = newTemplateCode(code, 'INST');
  return createSystemSiteTemplate({
    name: item.name,
    code: installCode,
    templateType: 'WEB',
    templateVersion: item.version,
    schemaVersion: String(content['schemaVersion'] ?? '1.0'),
    defaultThemeMode: 'LIGHT',
    source: 'SYSTEM_DEFAULT',
    description: item.description,
    defaultTemplate: false,
    content: installedCopy(content, code),
  });
}

/** DELETE /template-library/{code} */
export const removeSystemTemplateLibraryItem = (code: string) =>
  api.del<unknown>(`/template-library/${encodeURIComponent(code)}`);

/** Upload a template to the shared library: a site template whose content is marked `libraryEntry`. */
export function uploadSystemTemplateLibraryItem({
  name,
  description,
  content,
  audience,
}: {
  name: string;
  description: string;
  content: Record<string, unknown>;
  /** Church designs are offered to churches too; platform designs only here. */
  audience: 'TENANT' | 'SYSTEM_OWNER';
}) {
  const metadata = content['metadata'] as R | undefined;
  return createSystemSiteTemplate({
    name,
    description,
    code: newTemplateCode(String(content['templateCode'] ?? name), 'LIB'),
    templateType: 'WEB',
    templateVersion: String(metadata?.['templateVersion'] ?? '1.0.0'),
    schemaVersion: String(content['schemaVersion'] ?? '1.0'),
    defaultThemeMode: 'LIGHT',
    source: 'SYSTEM_DEFAULT',
    defaultTemplate: false,
    content: { ...content, metadata: { ...metadata, libraryEntry: true, audience } },
  });
}
