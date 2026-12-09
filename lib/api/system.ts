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
 *   GET  /system/dashboard          — aggregate stats
 *
 * Response parsing:
 *   Dashboard endpoints return a wrapper (PageResponse / table format). `fieldOf` +
 *   `findTableRows` extract data resiliently from any nesting or field-name variant.
 *   (Reproduced from the original lost session — go-worship-auth-endpoints.md.)
 */

import { api } from './client';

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

function normalizeStatus(raw: string): 'Active' | 'Pending' | 'Suspended' {
  const s = raw.toUpperCase();
  if (s === 'ACTIVE' || s === 'ENABLED') return 'Active';
  if (s === 'SUSPENDED' || s === 'DISABLED' || s === 'BANNED') return 'Suspended';
  return 'Pending';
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
  status: 'Active' | 'Pending' | 'Suspended';
  plan: string;
  members: number;
  createdAt: string;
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
  const rawStatus = fieldOf(row, ['status', 'tenantStatus', 'accountStatus']);
  const status = rawStatus ? normalizeStatus(rawStatus) : 'Pending';
  const plan = fieldOf(row, ['planName', 'plan', 'subscriptionPlan', 'subscription', 'tier']);
  const members = Number(fieldOf(row, ['memberCount', 'members', 'totalMembers', 'userCount']) || 0);
  const createdAt = fmtDate(fieldOf(row, ['createdAt', 'registeredAt', 'joinedAt', 'createdDate']));
  const email = fieldOf(row, ['email', 'billingEmail', 'adminEmail', 'contactEmail']) || undefined;
  const phone = fieldOf(row, ['phone', 'phoneNumber', 'contactPhone']) || undefined;
  const lastActive = fmtDate(fieldOf(row, ['lastActive', 'lastActiveAt', 'lastSeen', 'updatedAt'])) || undefined;
  const adminUsers = Number(fieldOf(row, ['adminUsers', 'adminCount', 'adminUserCount'])) || undefined;
  const rawGiving = fieldOf(row, ['totalGiving', 'givingVolume', 'totalRevenue', 'givingTotal']);
  const totalGiving = rawGiving ? (rawGiving.startsWith('$') ? rawGiving : `$${Number(rawGiving).toLocaleString()}`) : undefined;
  return { id, name, domain, status, plan, members, createdAt, email, phone, slug: slug || undefined, lastActive, adminUsers, totalGiving };
}

export async function getSystemTenants(page = 0, size = 25): Promise<SystemTenant[]> {
  const data = await api.get<unknown>(`/system/tenants?page=${page}&size=${size}&sort=name,asc`);
  const rows = findTableRows(data, 'tenant');
  return rows.map(mapTenant).filter((t) => t.name);
}

export async function getSystemTenant(id: string): Promise<SystemTenant | null> {
  try {
    const data = await api.get<unknown>(`/system/tenants/${encodeURIComponent(id)}/management`);
    if (!data || typeof data !== 'object') return null;
    const mgmt = data as Record<string, unknown>;
    const tenant = (mgmt['tenant'] ?? mgmt) as R;
    return mapTenant(tenant);
  } catch {
    return null;
  }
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

/** GET /system/tenants/management (paginated list with administrator info) */
export const getSystemTenantManagementPage = (page = 0, size = 25) =>
  api.get<{ content?: SystemTenantManagementResponse[]; totalElements?: number; totalPages?: number }>(
    `/system/tenants/management?page=${page}&size=${size}&sort=name,asc`
  );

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
  status: 'Active' | 'Inactive';
  lastLogin: string;
  createdAt: string;
};

function mapRole(row: R): string {
  const codes = row['roleCodes'];
  const first = Array.isArray(codes) && codes.length ? String(codes[0]) : '';
  const userType = first || fieldOf(row, ['userType', 'role', 'roleCode']);
  switch (userType.toUpperCase()) {
    case 'SUPER_SYSTEM_ADMIN':
    case 'SUPER_ADMIN':
    case 'SYSTEM_SUPER_ADMIN': return 'Super Admin';
    case 'SYSTEM':
    case 'SYSTEM_ADMIN':       return 'Admin';
    case 'SYSTEM_SUPPORT':     return 'Support';
    case 'SYSTEM_AUDITOR':     return 'Auditor';
    default: return userType || 'Admin';
  }
}

function mapUser(row: R): SystemUser {
  const id = fieldOf(row, ['id', 'userId']);
  const name = fieldOf(row, ['displayName', 'fullName', 'name', 'username']);
  const email = fieldOf(row, ['email', 'emailAddress', 'username']);
  const role = mapRole(row);
  const rawStatus = fieldOf(row, ['status', 'accountStatus', 'userStatus']);
  const status = rawStatus.toUpperCase() === 'ACTIVE' ? 'Active' : 'Inactive';
  const lastLogin = fmtDate(fieldOf(row, ['lastLoginAt', 'lastLogin', 'lastActivity', 'lastSeen']));
  const createdAt = fmtDate(fieldOf(row, ['createdAt', 'createdDate', 'registeredAt']));
  return { id, name, email, role, status, lastLogin, createdAt };
}

export async function getSystemUsers(): Promise<SystemUser[]> {
  const data = await api.get<unknown>('/system/users');
  const rows = findTableRows(data, 'user');
  return rows.map(mapUser).filter((u) => u.name || u.email);
}

/* -------- System dashboard stats -------- */

export type SystemStats = {
  totalTenants: number;
  activeTenants: number;
  totalUsers: number;
  givingVolume: string;
  trialTenants: number;
  overduePayments: number;
  pendingPayments?: number;
  newTenants?: number;
  totalCampuses?: number;
  activeUsers?: number;
  newUsers?: number;
  activeSessions?: number;
  riskySessions?: number;
  successfulAuths?: number;
  failedAuths?: number;
  lockedAccounts?: number;
  mfaEnabledUsers?: number;
  auditFailures?: number;
  upcomingEvents?: number;
  attendanceRecords?: number;
  visitorFollowUps?: number;
  publishedSermons?: number;
};

export async function getSystemStats(): Promise<SystemStats | null> {
  // /system/dashboard not in backend API — only /dashboard (root) exists.
  return null;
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

/** PUT /system/tenants/{id} */
export const updateSystemTenant = (id: string, payload: UpdateTenantPayload) =>
  api.put<unknown>(`/system/tenants/${encodeURIComponent(id)}`, payload);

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
export const getSystemUser = (userId: string) =>
  api.get<SystemUser>(`/system/users/${encodeURIComponent(userId)}`);

/** PUT /system/users/{userId} */
export const updateSystemUser = (userId: string, payload: Partial<ProvisionSystemUserPayload>) =>
  api.put<SystemUser>(`/system/users/${encodeURIComponent(userId)}`, payload);

/** DELETE /system/users/{userId} */
export const deleteSystemUser = (userId: string) =>
  api.del<unknown>(`/system/users/${encodeURIComponent(userId)}`);

/** GET /system/users/{userId}/roles */
export const getSystemUserRoles = (userId: string) =>
  api.get<unknown[]>(`/system/users/${encodeURIComponent(userId)}/roles`);

/** POST /system/users/{userId}/roles */
export const setSystemUserRoles = (userId: string, payload: { roleId: string }) =>
  api.post<unknown>(`/system/users/${encodeURIComponent(userId)}/roles`, payload);

/* -------- System Tenant Lifecycle Actions (/system/tenants/{tenantId}/*) ---- */

export type TenantActionResponse = {
  ok?: boolean;
  code?: string;
  message?: string;
  serverTime?: string;
  data?: Record<string, unknown>;
};

/** PATCH /system/tenants/{tenantId}/activate */
export const activateSystemTenant = (tenantId: string) =>
  api.patch<TenantActionResponse>(`/system/tenants/${encodeURIComponent(tenantId)}/activate`);

/** PATCH /system/tenants/{tenantId}/suspend */
export const suspendSystemTenant = (tenantId: string, reason?: string) => {
  const path = reason
    ? `/system/tenants/${encodeURIComponent(tenantId)}/suspend?reason=${encodeURIComponent(reason)}`
    : `/system/tenants/${encodeURIComponent(tenantId)}/suspend`;
  return api.patch<TenantActionResponse>(path);
};

/** DELETE /system/tenants/{tenantId}/soft-delete */
export const softDeleteSystemTenant = (tenantId: string) =>
  api.del<unknown>(`/system/tenants/${encodeURIComponent(tenantId)}/soft-delete`);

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

/** PUT /system/payment-gateways/{providerId} */
export const updateSystemPaymentGateway = (providerId: string, payload: Partial<CreatePaymentGatewayPayload>) =>
  api.put<SystemPaymentGateway>(`/system/payment-gateways/${encodeURIComponent(providerId)}`, payload);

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

export type SystemBrandingUpdatePayload = Omit<SystemBrandingFull, 'id' | 'domain' | 'assets' | 'updatedAt'>;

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
export async function uploadSystemBrandingAsset(category: string, file: File): Promise<SystemBrandingAsset> {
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
  return res.json() as Promise<SystemBrandingAsset>;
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

/** POST /system/tenants/{tenantId}/payment-gateways */
export const assignSystemTenantPaymentGateways = (tenantId: string, payload: AssignTenantGatewaysPayload) =>
  api.post<TenantPaymentGatewayAssignment>(`/system/tenants/${encodeURIComponent(tenantId)}/payment-gateways`, payload);

/** PATCH /system/tenants/{tenantId}/payment-gateways/{assignmentId}/active */
export const setSystemTenantGatewayActive = (tenantId: string, assignmentId: string, active: boolean) =>
  api.patch<TenantPaymentGatewayAssignment>(`/system/tenants/${encodeURIComponent(tenantId)}/payment-gateways/${encodeURIComponent(assignmentId)}/active`, { active });

/** PATCH /system/tenants/{tenantId}/payment-gateways/{assignmentId}/primary */
export const setSystemTenantPrimaryGateway = (tenantId: string, assignmentId: string) =>
  api.patch<TenantPaymentGatewayAssignment>(`/system/tenants/${encodeURIComponent(tenantId)}/payment-gateways/${encodeURIComponent(assignmentId)}/primary`);

/* -------- System Subscriptions (/system/subscriptions) --------------------- */

export type SystemSubscription = {
  id?: string;
  tenantId?: string;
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

/** GET /system/subscriptions/history (paginated) — PDF spec: system subscription list */
export const getSystemSubscriptions = (page = 0, size = 20, status?: string) => {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (status) params.set('status', status);
  return api.get<SystemSubscriptionsPagedResponse>(`/system/subscriptions/history?${params.toString()}`);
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
  eventType?: string;
  action?: string;
  actorId?: string;
  actorEmail?: string;
  targetType?: string;
  targetId?: string;
  description?: string;
  ipAddress?: string;
  createdAt?: string;
  severity?: string;
};

/** GET /system/audit/events/recent */
export async function getSystemAuditEventsRecent(): Promise<SystemAuditEvent[]> {
  const data = await api.get<unknown>('/system/audit/events/recent');
  return Array.isArray(data) ? (data as SystemAuditEvent[]) : [];
}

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
  code?: string;
  name: string;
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

/** DELETE /system/billing/plans/{planId} — not in live OpenAPI spec (GET PUT only); backend will reject. */
export const deleteSystemBillingPlan = (planId: string) =>
  api.del<unknown>(`/system/billing/plans/${encodeURIComponent(planId)}`);

/* -------- System Roles (/system/roles) ------------------------------------ */

export type SystemRole = {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  type?: string;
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

/** GET /system/roles */
export async function getSystemRoles(): Promise<SystemRole[]> {
  const data = await api.get<unknown>('/system/roles');
  return Array.isArray(data) ? (data as SystemRole[]) : [];
}

/** POST /system/roles */
export const createSystemRole = (payload: SystemRolePayload) =>
  api.post<SystemRole>('/system/roles', payload);

/** GET /system/roles/{id} */
export const getSystemRole = (id: string) =>
  api.get<SystemRole>(`/system/roles/${encodeURIComponent(id)}`);

/** PUT /system/roles/{id} */
export const updateSystemRole = (id: string, payload: Partial<SystemRolePayload>) =>
  api.put<SystemRole>(`/system/roles/${encodeURIComponent(id)}`, payload);

/** DELETE /system/roles/{id} */
export const deleteSystemRole = (id: string) =>
  api.del<unknown>(`/system/roles/${encodeURIComponent(id)}`);

/** GET /system/roles/{id}/permissions */
export const getSystemRolePermissions = (id: string) =>
  api.get<{ permissionIds?: string[]; permissions?: SystemPermission[]; [key: string]: unknown }>(
    `/system/roles/${encodeURIComponent(id)}/permissions`
  );

/** PUT /system/roles/{id}/permissions */
export const updateSystemRolePermissions = (id: string, payload: { permissionIds: string[] }) =>
  api.put<SystemRole>(`/system/roles/${encodeURIComponent(id)}/permissions`, payload);

/* -------- System Permissions (/system/permissions) ----------------------- */

export type SystemPermission = {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  type?: string;
  scope?: string;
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

/** POST /system/permissions */
export const createSystemPermission = (payload: Partial<SystemPermission>) =>
  api.post<SystemPermission>('/system/permissions', payload);

/** GET /system/permissions/{id} */
export const getSystemPermissionById = (id: string) =>
  api.get<SystemPermission>(`/system/permissions/${encodeURIComponent(id)}`);

/** PUT /system/permissions/{id} */
export const updateSystemPermission = (id: string, payload: Partial<SystemPermission>) =>
  api.put<SystemPermission>(`/system/permissions/${encodeURIComponent(id)}`, payload);

/** DELETE /system/permissions/{id} */
export const deleteSystemPermission = (id: string) =>
  api.del<unknown>(`/system/permissions/${encodeURIComponent(id)}`);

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

/** PUT /system/site-templates/{templateId}/content */
export const updateSystemSiteTemplateContent = (templateId: string, payload: Record<string, unknown>) =>
  api.put<Record<string, unknown>>(`/system/site-templates/${encodeURIComponent(templateId)}/content`, payload);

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

/** GET /system/audit/export/recent.csv */
export function systemAuditExportUrl(): string {
  return '/bff/gw/system/audit/export/recent.csv';
}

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


/* -------- System Communications (/system/communications) --------------- */

/** POST /system/communications */
export const sendSystemCommunication = (payload: Record<string, unknown>) =>
  api.post<unknown>('/system/communications', payload);

/** GET /system/communications/sent */
export const getSystemCommunicationsSent = (page = 0, size = 20) =>
  api.get<unknown>(`/system/communications/sent?page=${page}&size=${size}`);

/** GET /system/communications/sent/{batchId}/recipients */
export const getSystemCommunicationRecipients = (batchId: string) =>
  api.get<unknown[]>(`/system/communications/sent/${encodeURIComponent(batchId)}/recipients`);

/** GET /system/communications/targets/tenants */
export const getSystemCommunicationTargets = () =>
  api.get<unknown[]>('/system/communications/targets/tenants');


/* -------- System Support Tickets (/system/support/tickets) ------------- */

export type SupportTicket = {
  id?: string;
  ticketNumber?: string;
  subject?: string;
  description?: string;
  status?: string;
  priority?: string;
  requesterName?: string;
  requesterEmail?: string;
  assignedTo?: string;
  createdAt?: string;
  updatedAt?: string;
  messages?: SupportTicketMessage[];
  deviceInfo?: Record<string, string>;
};

export type SupportTicketMessage = {
  id?: string;
  sender?: string;
  content?: string;
  createdAt?: string;
};

/** GET /system/support/tickets */
export const getSystemSupportTickets = (page = 0, size = 20) =>
  api.get<unknown>(`/system/support/tickets?page=${page}&size=${size}`);

/** GET /system/support/tickets/open */
export const getSystemSupportTicketsOpen = (page = 0, size = 20) =>
  api.get<unknown>(`/system/support/tickets/open?page=${page}&size=${size}`);

/** GET /system/support/tickets/{id} */
export const getSystemSupportTicket = (id: string) =>
  api.get<SupportTicket>(`/system/support/tickets/${encodeURIComponent(id)}`);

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
    createdAt: String(raw['addedAt'] ?? raw['createdAt'] ?? raw['updatedAt'] ?? ''),
  };
}

/** GET /template-library + /template-library/uploads (combined, client-filtered) */
export async function getSystemTemplateLibrary(params?: {
  search?: string;
  collection?: string;
  sort?: string;
}): Promise<TemplateLibraryItem[]> {
  const [catalog, uploads] = await Promise.allSettled([
    api.get<unknown>('/template-library'),
    api.get<unknown>('/template-library/uploads'),
  ]);

  const catalogRows: R[] =
    catalog.status === 'fulfilled'
      ? Array.isArray(catalog.value)
        ? (catalog.value as R[])
        : findTableRows(catalog.value)
      : [];
  const uploadRows: R[] =
    uploads.status === 'fulfilled'
      ? Array.isArray(uploads.value)
        ? (uploads.value as R[])
        : findTableRows(uploads.value)
      : [];

  // If both calls failed, re-throw the catalog error so callers see a 404 / network error.
  if (catalog.status === 'rejected' && uploads.status === 'rejected') {
    throw catalog.reason as Error;
  }

  let result = [
    ...catalogRows.map((r) => normalizeLibraryItem(r, false)),
    ...uploadRows.map((r) => normalizeLibraryItem(r, true)),
  ];

  const q = params?.search?.toLowerCase();
  if (q) {
    result = result.filter((item) =>
      `${item.name} ${item.description} ${item.collection}`.toLowerCase().includes(q)
    );
  }
  if (params?.collection && params.collection !== 'all') {
    result = result.filter(
      (item) => (item.collection ?? '').toLowerCase() === params.collection!.toLowerCase()
    );
  }

  const sort = params?.sort ?? 'newest';
  if (sort === 'name_asc') result.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
  else if (sort === 'name_desc') result.sort((a, b) => (b.name ?? '').localeCompare(a.name ?? ''));
  else if (sort === 'oldest') result.sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''));
  else result.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

  return result;
}

/** GET /template-library/{code} */
export const getSystemTemplateLibraryItem = (code: string) =>
  api.get<R>(`/template-library/${encodeURIComponent(code)}`);

/**
 * Install a library template: fetch it, create a unique draft code, then POST
 * to /system/site-templates — the same two-step the reference SPA uses.
 */
export async function installSystemTemplateLibraryItem(code: string): Promise<Record<string, unknown>> {
  const raw = await api.get<R>(`/template-library/${encodeURIComponent(code)}`);
  const content = (raw?.['content'] ?? {}) as R;
  const installCode = `${code.slice(0, 49)}_INST_${Date.now().toString(36).toUpperCase()}`;
  const installContent: R = {
    ...content,
    templateCode: installCode,
    metadata: {
      ...((typeof content['metadata'] === 'object' && content['metadata'] !== null
        ? content['metadata']
        : {}) as R),
      libraryOrigin: code,
      libraryEntry: false,
    },
  };
  return createSystemSiteTemplate({
    name: String(raw?.['name'] ?? ''),
    code: installCode,
    templateType: 'WEB',
    templateVersion: String(raw?.['version'] ?? raw?.['templateVersion'] ?? '1.0.0'),
    schemaVersion: String(installContent['schemaVersion'] ?? '1.0'),
    defaultThemeMode: 'LIGHT',
    source: 'SYSTEM_DEFAULT',
    description: String(raw?.['description'] ?? ''),
    defaultTemplate: false,
    content: installContent,
  });
}

/** DELETE /template-library/{code} */
export const removeSystemTemplateLibraryItem = (code: string) =>
  api.del<unknown>(`/template-library/${encodeURIComponent(code)}`);

/**
 * Upload a template to the shared library: POST to /system/site-templates
 * with libraryEntry:true in the content metadata, matching reference SPA behaviour.
 */
export const uploadSystemTemplateLibraryItem = (payload: Record<string, unknown>) => {
  const raw = payload.content as R | undefined;
  const content: R = {
    ...(typeof raw === 'object' && raw !== null ? raw : {}),
    metadata: {
      ...((typeof raw?.['metadata'] === 'object' && raw?.['metadata'] !== null
        ? raw['metadata']
        : {}) as R),
      libraryEntry: true,
      audience: 'SYSTEM_OWNER',
    },
  };
  return createSystemSiteTemplate({
    ...payload,
    templateType: 'WEB',
    source: 'SYSTEM_DEFAULT',
    defaultTemplate: false,
    content,
  });
};

/** GET /template-library/{code} — returns the full item including content for preview */
export const getSystemTemplateLibraryPreview = (code: string) =>
  api.get<Record<string, unknown>>(`/template-library/${encodeURIComponent(code)}`);

/** POST /system/support/tickets/{id}/reply */
export const replySystemSupportTicket = (id: string, payload: { content: string }) =>
  api.post<unknown>(`/system/support/tickets/${encodeURIComponent(id)}/reply`, payload);

/* -------- System Site Pages (/system/site-pages) ----------------------- */

export type SitePageView = {
  slug: string;
  title: string;
  body: string;
  mode: 'TEXT' | 'DOCUMENT';
  published: boolean;
  ready: boolean;
  fileName?: string;
  contentType?: string;
  fileUrl?: string;
  revision: number;
  updatedAt?: string;
};

export type SitePageUpdatePayload = {
  title: string;
  body: string;
  mode: 'TEXT' | 'DOCUMENT';
  published: boolean;
  uploadId?: string | null;
  expectedRevision: number;
};

/** GET /system/site-pages */
export const getSystemSitePages = () =>
  api.get<SitePageView[]>('/system/site-pages');

/** PUT /system/site-pages/{slug} */
export const updateSystemSitePage = (slug: string, payload: SitePageUpdatePayload) =>
  api.put<SitePageView>(`/system/site-pages/${encodeURIComponent(slug)}`, payload);

/** POST /system/site-pages/{slug}/uploads */
export const uploadSystemSitePageDocument = (slug: string, file: File) => {
  const data = new FormData();
  data.append('file', file);
  return api.post<{ uploadId: string; fileName: string; contentType: string; extractedText: string }>(
    `/system/site-pages/${encodeURIComponent(slug)}/uploads`,
    data
  );
};
