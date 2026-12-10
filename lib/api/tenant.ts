/**
 * Tenant (church) portal API helpers (Bearer via /bff/gw).
 *
 * All paths target the tenant's OWN host (Option A).  In the BFF the
 * `resolveUpstream` helper routes localhost → api.go-worship.com, and any
 * church subdomain/custom domain → its own API.  Client-side calls go through
 * /bff/gw which threads the incoming Host header to the upstream, so tenantId
 * is always resolved from the Host — never from a body field.
 *
 * CONFIRMED endpoints (from the Postman collection / live HAR):
 *   TN-007  POST /tenant/admin/users/customers         — ADMIN provisions a member (confirmed from OpenAPI spec)
 *   CU-001  POST /public/customers/register            — member SELF-registers (DIRECT; public, no Bearer needed)
 *
 * NOTE: /tenant/admin/users/provision (TN-006 staff/admin provisioning) is absent from
 * the confirmed backend OpenAPI spec — provisionTenantUser() is disabled below.
 * All paths are verified against the live DO OpenAPI spec at /v3/api-docs.
 */

import { api } from './client';

/* -------- Resilient response helpers (same pattern as system.ts) -------- */

type R = Record<string, unknown>;

function fieldOf(obj: R, keys: string[], fallback = ''): string {
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && v !== '') return String(v);
  }
  return fallback;
}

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

/* -------- Tenant Event -------- */

export type TenantEvent = {
  id: string;
  name: string;
  eventDate: string;
  eventTime: string;
  location: string;
  type: string;
  status: string;
  registrations: number;
  createdAt: string;
  recurrenceRootId?: string;
  recurrenceRule?: string;
  description?: string;
};

function mapEvent(row: R): TenantEvent {
  const startAt = fieldOf(row, ['startAt', 'eventDate', 'date', 'startDate', 'startTime']);
  return {
    id: fieldOf(row, ['id', 'eventId']),
    name: fieldOf(row, ['name', 'title', 'eventName', 'displayName']),
    eventDate: startAt.split('T')[0] || '',
    eventTime: startAt.includes('T') ? startAt.split('T')[1]?.substring(0, 5) : '',
    location: fieldOf(row, ['location', 'venue', 'address']),
    type: fieldOf(row, ['eventType', 'type', 'category']),
    status: fieldOf(row, ['status', 'eventStatus']),
    registrations: Number(fieldOf(row, ['registrationCount', 'registrations', 'attendees', 'totalRegistrations']) || 0),
    createdAt: fmtDate(fieldOf(row, ['createdAt', 'createdDate'])),
    recurrenceRootId: fieldOf(row, ['recurrenceRootId']) || undefined,
    recurrenceRule: fieldOf(row, ['recurrenceRule']) || undefined,
    description: fieldOf(row, ['description']) || undefined,
  };
}

export type EventType = 'SERVICE' | 'GROUP_MEETING' | 'CONFERENCE' | 'TRAINING' | 'OUTREACH' | 'OTHER';
export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'IN_PROGRESS' | 'COMPLETED' | 'ARCHIVED' | 'CANCELED';

export type CreateEventPayload = {
  name: string;
  eventType?: EventType;
  description?: string;
  location?: string;
  startAt?: string;
  endAt?: string;
  registrationRequired?: boolean;
  maxCapacity?: number;
  status?: EventStatus;
  reminderHours?: number;
};

/** POST /tenant/events */
export async function createTenantEvent(payload: CreateEventPayload): Promise<unknown> {
  return api.post<unknown>('/tenant/events', payload);
}

/** GET /tenant/events */
export async function getTenantEvents(): Promise<TenantEvent[]> {
  const data = await api.get<unknown>('/tenant/events');
  return findTableRows(data, 'event').map(mapEvent).filter((e) => e.name);
}

/** PUT /tenant/events/{eventId} */
export const updateTenantEvent = (eventId: string, payload: Partial<CreateEventPayload>) =>
  api.put<TenantEvent>(`/tenant/events/${encodeURIComponent(eventId)}`, payload);

/** PATCH /tenant/events/{eventId}/publish */
export const publishTenantEvent = (eventId: string) =>
  api.patch<unknown>(`/tenant/events/${encodeURIComponent(eventId)}/publish`);

/** PATCH /tenant/events/{eventId}/unpublish */
export const unpublishTenantEvent = (eventId: string) =>
  api.patch<unknown>(`/tenant/events/${encodeURIComponent(eventId)}/unpublish`);

/** PATCH /tenant/events/{eventId}/archive */
export const archiveTenantEvent = (eventId: string) =>
  api.patch<unknown>(`/tenant/events/${encodeURIComponent(eventId)}/archive`);

/** GET /tenant/events/{eventId} */
export async function getTenantEvent(id: string): Promise<TenantEvent | null> {
  try {
    const data = await api.get<unknown>(`/tenant/events/${id}`);
    if (!data || typeof data !== 'object') return null;
    const d = data as R;
    const row = (d['data'] ?? d) as R;
    return mapEvent(row);
  } catch {
    return null;
  }
}

/* -------- Tenant Member (Customer) -------- */

export type TenantMember = {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: 'Active' | 'Inactive';
  joinedAt: string;
  groups: string[];
  userType?: string;
  createdBy?: string;
};

function mapMember(row: R): TenantMember {
  const codes: string[] = Array.isArray(row['groupNames'])
    ? (row['groupNames'] as string[])
    : [];
  return {
    id: fieldOf(row, ['id', 'userId', 'customerId']),
    name: fieldOf(row, ['displayName', 'fullName', 'name', 'username']),
    email: fieldOf(row, ['email', 'emailAddress']),
    phone: fieldOf(row, ['phone', 'mobilePhone', 'phoneNumber']),
    status: fieldOf(row, ['status', 'accountStatus']).toUpperCase() === 'ACTIVE' ? 'Active' : 'Inactive',
    joinedAt: fmtDate(fieldOf(row, ['createdAt', 'registeredAt', 'joinedAt'])),
    groups: codes,
    userType: fieldOf(row, ['userType', 'type', 'accountType']) || undefined,
    createdBy: fieldOf(row, ['createdBy', 'createdByEmail', 'invitedBy']) || undefined,
  };
}

/** GET /tenant/admin/users */
export async function getTenantMembers(): Promise<TenantMember[]> {
  const data = await api.get<unknown>('/tenant/admin/users');
  return findTableRows(data, 'user').map(mapMember).filter((m) => m.email);
}

/** GET /tenant/admin/users — no individual endpoint; fetches the full list and finds by ID. */
export async function getTenantMember(id: string): Promise<TenantMember | null> {
  try {
    const all = await getTenantMembers();
    return all.find((m) => m.id === id) ?? null;
  } catch {
    return null;
  }
}

/** PUT /tenant/admin/users/{userId} */
export const updateTenantUser = (userId: string, payload: { displayName: string }) =>
  api.put<unknown>(`/tenant/admin/users/${encodeURIComponent(userId)}`, payload);

/** GET /tenant/admin/users/{userId}/roles. Returns the ids of the assigned roles. */
export const getTenantUserRoleIds = (userId: string) =>
  api.get<string[]>(`/tenant/admin/users/${encodeURIComponent(userId)}/roles`);

/** POST /tenant/admin/users/{userId}/roles. Adds one role; the API has no route that removes one. */
export const assignTenantUserRole = (userId: string, roleId: string) =>
  api.post<unknown>(`/tenant/admin/users/${encodeURIComponent(userId)}/roles`, { roleId });

/** POST /tenant/admin/users/{userId}/migrate-to-customer */
export const migrateTenantUserToCustomer = (userId: string) =>
  api.post<unknown>(`/tenant/admin/users/${encodeURIComponent(userId)}/migrate-to-customer`);

/* -------- Tenant Group -------- */

export type TenantGroup = {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  leaderId: string;
  leaderName: string;
  status: string;
  createdAt: string;
  meetingDays?: string[];
  meetingTime?: string;
  meetingFrequency?: string;
  venueName?: string;
  onlineMeetingLink?: string;
};

function mapGroup(row: R): TenantGroup {
  return {
    id: fieldOf(row, ['id', 'groupId']),
    name: fieldOf(row, ['name', 'groupName', 'title']),
    description: fieldOf(row, ['description', 'about']),
    memberCount: Number(fieldOf(row, ['memberCount', 'members', 'totalMembers']) || 0),
    leaderId: fieldOf(row, ['leaderId', 'ownerId']),
    leaderName: fieldOf(row, ['leaderName', 'leader', 'ownerName']),
    status: fieldOf(row, ['status', 'groupStatus']),
    createdAt: fmtDate(fieldOf(row, ['createdAt', 'createdDate'])),
    meetingDays: Array.isArray(row['meetingDays']) ? (row['meetingDays'] as string[]) : undefined,
    meetingTime: fieldOf(row, ['meetingTime', 'time']) || undefined,
    meetingFrequency: fieldOf(row, ['meetingFrequency', 'frequency', 'schedule']) || undefined,
    venueName: fieldOf(row, ['venueName', 'venue', 'location']) || undefined,
    onlineMeetingLink: fieldOf(row, ['onlineMeetingLink', 'meetingLink', 'zoomLink', 'onlineLink']) || undefined,
  };
}

/** GET /tenant/admin/groups — no groups endpoint exists in the backend API. */
export async function getTenantGroups(): Promise<TenantGroup[]> {
  // /tenant/admin/groups not in backend API — return empty
  return [];
}

/** GET /tenant/admin/groups/:id — no groups endpoint exists in the backend API. */
export async function getTenantGroup(_id: string): Promise<TenantGroup | null> {
  // /tenant/admin/groups not in backend API — return null
  return null;
}

export type CreateGroupPayload = {
  name: string;
  type?: string;
  description?: string;
  leaderId?: string;
  leaderName?: string;
  meetingFrequency?: string;
  meetingDays?: string[];
  meetingTime?: string;
  meetingType?: string;
  venueName?: string;
  onlineMeetingLink?: string;
  isActive?: boolean;
  isPublic?: boolean;
};

/** POST /tenant/admin/groups — not implemented in backend; listed in KNOWN_LIMITATIONS. */
export async function createTenantGroup(_payload: CreateGroupPayload): Promise<void> {
  throw new Error('Group creation is not available — this endpoint does not exist in the current backend version.');
}

/** PUT /tenant/admin/groups/:id — not implemented in backend; listed in KNOWN_LIMITATIONS. */
export async function updateTenantGroup(_id: string, _payload: Partial<CreateGroupPayload>): Promise<void> {
  throw new Error('Group editing is not available — this endpoint does not exist in the current backend version.');
}

/* -------- Tenant Admin Dashboard Stats -------- */

export type TenantStats = {
  totalMembers: number;
  activeMembers: number;
  totalEvents: number;
  upcomingEvents: number;
  totalGroups: number;
  totalGiving: string;
  newMembers?: number;
  recentAttendance?: number;
  checkInsToday?: number;
};

export async function getTenantStats(): Promise<TenantStats | null> {
  try {
    const data = await api.get<R>('/tenant/admin/organization/analytics');
    if (!data || typeof data !== 'object') return null;
    const inner = ((data as R)['data'] ?? data) as R;
    return {
      totalMembers:   Number(fieldOf(inner, ['totalMembers', 'memberCount', 'members'])) || 0,
      activeMembers:  Number(fieldOf(inner, ['activeMembers', 'activeCount'])) || 0,
      totalEvents:    Number(fieldOf(inner, ['totalEvents', 'eventCount', 'events'])) || 0,
      upcomingEvents: Number(fieldOf(inner, ['upcomingEvents', 'upcoming'])) || 0,
      totalGroups:    Number(fieldOf(inner, ['totalGroups', 'groupCount', 'groups'])) || 0,
      totalGiving:    fieldOf(inner, ['totalGiving', 'givingVolume', 'totalRevenue', 'volume']),
      newMembers:     Number(fieldOf(inner, ['newMembers', 'newMemberCount', 'membersThisMonth'])) || undefined,
      recentAttendance: Number(fieldOf(inner, ['recentAttendance', 'attendanceCount', 'lastAttendance'])) || undefined,
      checkInsToday:  Number(fieldOf(inner, ['checkInsToday', 'todayCheckIns', 'dailyCheckIns', 'checkInCount'])) || undefined,
    };
  } catch {
    return null;
  }
}

/* -------- Tenant User Provisioning (confirmed: TN-006) -------- */

export type TenantUserType = 'TENANT' | 'TENANT_ADMIN' | 'TENANT_MANAGER' | 'TENANT_STAFF';

export type ProvisionTenantUserPayload = {
  email: string;
  username: string;
  displayName: string;
  userType: TenantUserType;
  roleCodes: string[];
  sendInviteEmail?: boolean;
  profile?: {
    fullName?: string;
    email?: string;
    phone?: string;
    jobTitle?: string;
    department?: string;
    preferredLocale?: string;
    preferredTimezone?: string;
  };
};

/** TN-006  POST /tenant/admin/users/provision — not implemented in backend; listed in KNOWN_LIMITATIONS. */
export const provisionTenantUser = (_payload: ProvisionTenantUserPayload): Promise<unknown> => {
  throw new Error('Admin user provisioning is not available — this endpoint does not exist in the current backend version.');
};

/* -------- Member Provisioning (confirmed: TN-007) -------- */

export type ProvisionTenantMemberPayload = {
  email: string;
  username?: string;
  displayName: string;
  profile?: {
    fullName?: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    address?: string;
    preferredLocale?: string;
    preferredTimezone?: string;
  };
};

/** TN-007  POST /tenant/admin/users/customers — ADMIN provisions a member (confirmed path, no /provision suffix) */
export const provisionTenantMember = (payload: ProvisionTenantMemberPayload) =>
  api.post<unknown>('/tenant/admin/users/customers', payload);

/* -------- Member self-service content -------- */

/** GET /tenant/events — confirmed in spec; used for customer event listings (/self/events is absent). */
export async function getSelfEvents(): Promise<TenantEvent[]> {
  return getTenantEvents();
}

/** GET /tenant/events/:id — confirmed in spec; used for customer single-event view. */
export async function getSelfEvent(id: string): Promise<TenantEvent | null> {
  return getTenantEvent(id);
}

/** GET /self/groups — not in backend API; no groups endpoint exists. */
export async function getSelfGroups(): Promise<TenantGroup[]> {
  // /self/groups not in backend API — return empty
  return [];
}

/** GET /self/groups/activities — not in backend API; no groups endpoint exists. */
export async function getSelfGroupActivities(): Promise<import('@/types/groups').GroupActivity[]> {
  // /self/groups/activities not in backend API — return empty
  return [];
}

/* -------- Tenant Branding (GET/PUT/DELETE /tenant/branding + assets) -------- */

export type TenantBrandingFull = {
  id?: string;
  domain?: string;
  title?: string;
  name?: string;
  /** Alias for `name` — kept for backward compatibility with existing components. */
  organizationName?: string;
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
  /** Alias for `primaryFont` — kept for backward compatibility. */
  fontFamily?: string;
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
  /** Alias for `twitterHandle` — kept for backward compatibility. */
  logoUrl?: string;
  faviconUrl?: string;
  assets?: BrandingAsset[];
  updatedAt?: string;
};

export type TenantBrandingUpdatePayload = Omit<TenantBrandingFull, 'id' | 'domain' | 'assets' | 'updatedAt'>;

export type TenantBranding = TenantBrandingFull;

export type BrandingAsset = {
  id: string;
  category: string;
  fileName: string;
  url: string;
  contentType: string;
  contentLength: number;
  checksum?: string;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

/** GET /tenant/branding */
export async function getTenantBranding(): Promise<TenantBrandingFull> {
  const data = await api.get<R>('/tenant/branding');
  const d = (data ?? {}) as TenantBrandingFull;
  d.organizationName = d.organizationName ?? d.name;
  d.fontFamily = d.fontFamily ?? d.primaryFont;
  return d;
}

/** PUT /tenant/branding */
export async function updateTenantBranding(payload: TenantBrandingUpdatePayload): Promise<TenantBrandingFull> {
  return api.put<TenantBrandingFull>('/tenant/branding', payload);
}

/** DELETE /tenant/branding */
export async function deleteTenantBranding(): Promise<void> {
  await api.del('/tenant/branding');
}

/** PATCH /tenant/branding/activate */
export async function activateTenantBranding(): Promise<TenantBrandingFull> {
  return api.patch<TenantBrandingFull>('/tenant/branding/activate');
}

/** GET /tenant/branding/assets */
export async function getTenantBrandingAssets(): Promise<BrandingAsset[]> {
  const data = await api.get<unknown>('/tenant/branding/assets');
  return Array.isArray(data) ? (data as BrandingAsset[]) : [];
}

/** POST /tenant/branding/assets/{category} (multipart) */
export async function uploadBrandingAsset(category: string, file: File): Promise<BrandingAsset> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(`/bff/gw/tenant/branding/assets/${encodeURIComponent(category)}`, {
    method: 'POST',
    body: fd,
    credentials: 'include',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error((body as R)?.message as string || `Upload failed (${res.status})`);
  }
  return res.json() as Promise<BrandingAsset>;
}

/** DELETE /tenant/branding/assets/{assetId} */
export async function deleteBrandingAsset(assetId: string): Promise<void> {
  await api.del(`/tenant/branding/assets/${encodeURIComponent(assetId)}`);
}

/* -------- Tenant User Lifecycle Actions (/tenant/admin/users/lifecycle) ----- */

/** PATCH /tenant/admin/users/lifecycle/{userId}/activate */
export const activateTenantUser = (userId: string) =>
  api.patch<unknown>(`/tenant/admin/users/lifecycle/${encodeURIComponent(userId)}/activate`);

/** PATCH /tenant/admin/users/lifecycle/{userId}/suspend */
export const suspendTenantUser = (userId: string) =>
  api.patch<unknown>(`/tenant/admin/users/lifecycle/${encodeURIComponent(userId)}/suspend`);

/** PATCH /tenant/admin/users/lifecycle/{userId}/unlock */
export const unlockTenantUser = (userId: string) =>
  api.patch<unknown>(`/tenant/admin/users/lifecycle/${encodeURIComponent(userId)}/unlock`);

/** POST /tenant/admin/users/lifecycle/{userId}/force-password-reset */
export const forcePasswordResetTenantUser = (userId: string) =>
  api.post<unknown>(`/tenant/admin/users/lifecycle/${encodeURIComponent(userId)}/force-password-reset`);

/** POST /tenant/admin/users/lifecycle/{userId}/reset-mfa */
export const resetMfaTenantUser = (userId: string) =>
  api.post<unknown>(`/tenant/admin/users/lifecycle/${encodeURIComponent(userId)}/reset-mfa`);

/** POST /tenant/admin/users/lifecycle/{userId}/revoke-sessions */
export const revokeSessionsTenantUser = (userId: string) =>
  api.post<unknown>(`/tenant/admin/users/lifecycle/${encodeURIComponent(userId)}/revoke-sessions`);

/** DELETE /tenant/admin/users/lifecycle/{userId} */
export const deleteTenantUser = (userId: string) =>
  api.del<unknown>(`/tenant/admin/users/lifecycle/${encodeURIComponent(userId)}`);

/* -------- Tenant Donations / Funds (/tenant/donations/funds) ---------------- */

export type DonationFund = {
  id?: string;
  tenantId?: string;
  name?: string;
  code?: string;
  fundType?: string;
  status?: string;
  description?: string;
  defaultForOnline?: boolean;
  createdAt?: string;
  updatedAt?: string;
  deleted?: boolean;
};

export type CreateDonationFundPayload = {
  name: string;
  code?: string;
  fundType?: string;
  status?: string;
  description?: string;
  defaultForOnline?: boolean;
};

/** GET /tenant/donations/funds */
export async function getDonationFunds(): Promise<DonationFund[]> {
  const data = await api.get<unknown>('/tenant/donations/funds');
  return Array.isArray(data) ? (data as DonationFund[]) : [];
}

/** POST /tenant/donations/funds */
export const createDonationFund = (payload: CreateDonationFundPayload) =>
  api.post<DonationFund>('/tenant/donations/funds', payload);

/** GET /tenant/donations/funds/{fundId} */
export const getDonationFund = (fundId: string) =>
  api.get<DonationFund>(`/tenant/donations/funds/${encodeURIComponent(fundId)}`);

/** PUT /tenant/donations/funds/{fundId} */
export const updateDonationFund = (fundId: string, payload: Partial<CreateDonationFundPayload>) =>
  api.put<DonationFund>(`/tenant/donations/funds/${encodeURIComponent(fundId)}`, payload);

/** PATCH /tenant/donations/funds/{fundId}/deactivate */
export const deactivateDonationFund = (fundId: string) =>
  api.patch<unknown>(`/tenant/donations/funds/${encodeURIComponent(fundId)}/deactivate`);

/** DELETE /tenant/donations/funds/{fundId} */
export const deleteDonationFund = (fundId: string) =>
  api.del<unknown>(`/tenant/donations/funds/${encodeURIComponent(fundId)}`);

/* -------- Tenant Events Attendance (/tenant/events/attendance) -------------- */

export type EventAttendanceRecord = {
  id?: string;
  tenantId?: string;
  event?: {
    id?: string;
    name?: string;
    eventType?: string;
    startAt?: string;
    endAt?: string;
    location?: string;
    status?: string;
  };
  userProfileId?: string;
  status?: string;
  source?: string;
  checkInAt?: string;
  checkOutAt?: string;
  notes?: string;
  campus?: {
    id?: string;
    code?: string;
    name?: string;
    address?: string;
    active?: boolean;
  };
};

export type RecordAttendancePayload = {
  event?: { id: string };
  userProfileId?: string;
  status?: string;
  source?: string;
  checkInAt?: string;
  checkOutAt?: string;
  notes?: string;
  campus?: { id: string };
};

/** POST /tenant/events/attendance */
export const recordEventAttendance = (payload: RecordAttendancePayload) =>
  api.post<EventAttendanceRecord>('/tenant/events/attendance', payload);

/** GET /tenant/events/attendance/events/{eventId} */
export async function getEventAttendance(eventId: string): Promise<EventAttendanceRecord[]> {
  const data = await api.get<unknown>(`/tenant/events/attendance/events/${encodeURIComponent(eventId)}`);
  return Array.isArray(data) ? (data as EventAttendanceRecord[]) : [];
}

/* -------- Tenant Events Registrations (/tenant/events/registrations) -------- */

export type EventRegistration = {
  id?: string;
  tenantId?: string;
  event?: {
    id?: string;
    name?: string;
    eventType?: string;
    startAt?: string;
    endAt?: string;
    status?: string;
  };
  userProfileId?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  status?: string;
  registeredAt?: string;
  checkedInAt?: string;
};

/** GET /tenant/events/registrations/events/{eventId} */
export async function getEventRegistrations(eventId: string): Promise<EventRegistration[]> {
  const data = await api.get<unknown>(`/tenant/events/registrations/events/${encodeURIComponent(eventId)}`);
  return Array.isArray(data) ? (data as EventRegistration[]) : [];
}

/** POST /tenant/events/registrations/{registrationId}/check-in */
export const checkInEventRegistration = (registrationId: string) =>
  api.post<unknown>(`/tenant/events/registrations/${encodeURIComponent(registrationId)}/check-in`);

export type EventRecurrenceFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export type EventOccurrencesPayload = {
  frequency: EventRecurrenceFrequency;
  interval: number;
  count: number;
  timeZone: string;
};

/** POST /tenant/events/{eventId}/occurrences — creates draft copies and returns their ids. */
export const generateEventOccurrences = (eventId: string, payload: EventOccurrencesPayload) =>
  api.post<string[]>(`/tenant/events/${encodeURIComponent(eventId)}/occurrences`, payload);

/** GET /tenant/events/registrations/{registrationId} */
export const getEventRegistration = (registrationId: string) =>
  api.get<EventRegistration>(`/tenant/events/registrations/${encodeURIComponent(registrationId)}`);

/** PATCH /tenant/events/registrations/{registrationId}/cancel */
export const cancelEventRegistration = (registrationId: string) =>
  api.patch<unknown>(`/tenant/events/registrations/${encodeURIComponent(registrationId)}/cancel`);

/* -------- Tenant Campuses (/tenant/admin/campuses) -------------------------- */

export type TenantCampus = {
  id?: string;
  code?: string;
  name?: string;
  address?: string;
  active?: boolean;
};

export type CampusPayload = {
  code: string;
  name: string;
  address?: string;
};

/** GET /tenant/admin/campuses */
export async function getTenantCampuses(): Promise<TenantCampus[]> {
  const data = await api.get<unknown>('/tenant/admin/campuses');
  return Array.isArray(data) ? (data as TenantCampus[]) : [];
}

/** POST /tenant/admin/campuses */
export const createTenantCampus = (payload: CampusPayload) =>
  api.post<TenantCampus>('/tenant/admin/campuses', payload);

/** PUT /tenant/admin/campuses/{campusId} */
export const updateTenantCampus = (campusId: string, payload: Partial<CampusPayload>) =>
  api.put<TenantCampus>(`/tenant/admin/campuses/${encodeURIComponent(campusId)}`, payload);

/** DELETE /tenant/admin/campuses/{campusId} */
export const deleteTenantCampus = (campusId: string) =>
  api.del<unknown>(`/tenant/admin/campuses/${encodeURIComponent(campusId)}`);

/* -------- Tenant Admin Security Posture (/tenant/admin/security/posture) ---- */

/** GET /tenant/admin/security/posture */
export const getTenantSecurityPosture = () =>
  api.get<Record<string, unknown>>('/tenant/admin/security/posture');

/* -------- Tenant Admin Organization Readiness (/tenant/admin/organization/readiness) */

/** GET /tenant/admin/organization/readiness */
export const getTenantOrganizationReadiness = () =>
  api.get<Record<string, unknown>>('/tenant/admin/organization/readiness');

/* -------- Shared Lookups (/shared/lookups) ---------------------------------- */

/** GET /shared/auth-capabilities */
export const getSharedAuthCapabilities = () =>
  api.get<Record<string, unknown>>('/shared/auth-capabilities');

/** GET /shared/lookups */
export const getSharedLookups = () =>
  api.get<Record<string, unknown>>('/shared/lookups');

/** GET /shared/lookups/roles */
export const getSharedLookupRoles = () =>
  api.get<Record<string, unknown>>('/shared/lookups/roles');

/* -------- Tenant Notifications Messages (/tenant/notifications/messages) ---- */

export type NotificationMessage = {
  id?: string;
  tenantId?: string;
  channel?: string;
  ruleType?: string;
  subject?: string;
  body?: string;
  templateKey?: string;
  scheduledAt?: string;
  sentAt?: string;
  status?: string;
  systemInitiated?: boolean;
  notes?: string;
  recipients?: Array<{
    id?: string;
    recipientType?: string;
    channel?: string;
    targetEmail?: string;
    targetPhone?: string;
    deliveryStatus?: string;
    sentAt?: string;
    errorMessage?: string;
  }>;
};

/** GET /tenant/notifications/messages */
export async function getTenantNotificationMessages(): Promise<NotificationMessage[]> {
  const data = await api.get<unknown>('/tenant/notifications/messages');
  return Array.isArray(data) ? (data as NotificationMessage[]) : [];
}

/** GET /tenant/notifications/messages/{messageId} */
export const getTenantNotificationMessage = (messageId: string) =>
  api.get<NotificationMessage>(`/tenant/notifications/messages/${encodeURIComponent(messageId)}`);

/* -------- Tenant Site Templates (/tenant/site-templates) -------------------- */

export type SiteTemplateContent = {
  schemaVersion?: string;
  templateCode?: string;
  templateType?: string;
  designTokens?: Record<string, unknown>;
  applicationShell?: Record<string, unknown>;
  views?: Record<string, unknown>;
  responsiveRules?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
};

export type SiteTemplate = {
  id?: string;
  name?: string;
  code?: string;
  templateType?: string;
  templateVersion?: string;
  schemaVersion?: string;
  defaultThemeMode?: string;
  status?: string;
  source?: string;
  description?: string;
  system?: boolean;
  defaultTemplate?: boolean;
  customized?: boolean;
  previewUrl?: string;
  checksum?: string;
  content?: SiteTemplateContent;
  publishedAt?: string;
  updatedAt?: string;
};

export type PublishTemplatePayload = {
  expectedChecksum?: string;
  releaseNote?: string;
  makeDefault?: boolean;
};

/** GET /tenant/site-templates */
export async function getTenantSiteTemplates(templateType?: string): Promise<SiteTemplate[]> {
  const path = templateType
    ? `/tenant/site-templates?templateType=${encodeURIComponent(templateType)}`
    : '/tenant/site-templates';
  const data = await api.get<unknown>(path);
  return Array.isArray(data) ? (data as SiteTemplate[]) : [];
}

/** GET /tenant/site-templates/resolved */
export const getResolvedSiteTemplate = (templateType?: string) => {
  const path = templateType
    ? `/tenant/site-templates/resolved?templateType=${encodeURIComponent(templateType)}`
    : '/tenant/site-templates/resolved';
  return api.get<SiteTemplate>(path);
};

/** GET /tenant/site-templates/{templateId}/content */
export const getSiteTemplateContent = (templateId: string) =>
  api.get<SiteTemplateContent>(`/tenant/site-templates/${encodeURIComponent(templateId)}/content`);

/** POST /tenant/site-templates/{templateId}/publish */
export const publishSiteTemplate = (templateId: string, payload: PublishTemplatePayload) =>
  api.post<SiteTemplate>(`/tenant/site-templates/${encodeURIComponent(templateId)}/publish`, payload);

/** PUT /tenant/site-templates/{templateId} */
export const updateSiteTemplate = (templateId: string, payload: Partial<SiteTemplate>) =>
  api.put<SiteTemplate>(`/tenant/site-templates/${encodeURIComponent(templateId)}`, payload);

/** DELETE /tenant/site-templates/{templateId} */
export const deleteSiteTemplate = (templateId: string) =>
  api.del<unknown>(`/tenant/site-templates/${encodeURIComponent(templateId)}`);

/* -------- Notification Campaigns (/tenant/admin/notifications/campaigns) ---- */

/** POST /tenant/admin/notifications/campaigns/{campaignId}/execute */
export const sendCampaign = (campaignId: string) =>
  api.post<unknown>(`/tenant/admin/notifications/campaigns/${encodeURIComponent(campaignId)}/execute`);

/** POST /tenant/admin/notifications/campaigns/{campaignId}/cancel */
export const cancelCampaign = (campaignId: string) =>
  api.post<unknown>(`/tenant/admin/notifications/campaigns/${encodeURIComponent(campaignId)}/cancel`);

/** PUT /tenant/admin/notifications/campaigns/{campaignId} */
export const updateTenantCampaign = (campaignId: string, payload: Partial<CreateCampaignPayload>) =>
  api.put<TenantCampaign>(`/tenant/admin/notifications/campaigns/${encodeURIComponent(campaignId)}`, payload);

/** DELETE /tenant/admin/notifications/campaigns/{campaignId} */
export const deleteCampaign = (campaignId: string) =>
  api.del<void>(`/tenant/admin/notifications/campaigns/${encodeURIComponent(campaignId)}`);

/* -------- Tenant Billing Subscription Lifecycle + Plans -------------------- */

export type SubscriptionLifecycle = {
  subscriptionId?: string;
  previousStatus?: string;
  currentStatus?: string;
  reason?: string;
  effectiveAt?: string;
};

export type SubscriptionPlan = {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  price?: number;
  currency?: string;
  billingCycle?: string;
  trialPeriodDays?: number;
  maxUsers?: number;
  maxCampuses?: number;
  active?: boolean;
  publicPlan?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

/** GET /tenant/billing/subscription/lifecycle */
export const getTenantSubscriptionLifecycle = () =>
  api.get<SubscriptionLifecycle>('/tenant/billing/subscription/lifecycle');

/** GET /tenant/billing/subscription/plans */
export async function getTenantSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const data = await api.get<unknown>('/tenant/billing/subscription/plans');
  return Array.isArray(data) ? (data as SubscriptionPlan[]) : [];
}

/* -------- Tenant Billing Payments (/tenant/billing/payments) --------------- */

export type PaymentPayer = {
  userId?: string;
  userProfileId?: string;
  name?: string;
  email?: string;
};

export type PaymentBusinessReference = {
  type?: string;
  id?: string;
};

export type BillingPayment = {
  id?: string;
  tenantId?: string;
  paymentReference?: string;
  purpose?: string;
  source?: string;
  status?: string;
  amount?: number;
  currency?: string;
  payer?: PaymentPayer;
  businessReference?: PaymentBusinessReference;
  gatewayType?: string;
  gatewayReference?: string;
  providerSessionId?: string;
  paymentMethodId?: string;
  integrationType?: string;
  failureCode?: string;
  failureReason?: string;
  requestedAt?: string;
  processingAt?: string;
  authorizedAt?: string;
  paidAt?: string;
  failedAt?: string;
  canceledAt?: string;
  expiresAt?: string;
};

export type PagedResponse<T> = {
  totalElements?: number;
  totalPages?: number;
  first?: boolean;
  last?: boolean;
  numberOfElements?: number;
  size?: number;
  number?: number;
  empty?: boolean;
  content?: T[];
};

/** GET /tenant/billing/payments (paginated) */
export const getTenantBillingPayments = (page = 0, size = 20) =>
  api.get<PagedResponse<BillingPayment>>(`/tenant/billing/payments?page=${page}&size=${size}`);

/** GET /tenant/billing/payments/{paymentId} */
export const getTenantBillingPayment = (paymentId: string) =>
  api.get<BillingPayment>(`/tenant/billing/payments/${encodeURIComponent(paymentId)}`);

/** POST /tenant/billing/invoices/payments/{paymentReference}/token */
export const submitPaymentToken = (paymentReference: string, paymentToken: string) =>
  api.post<unknown>(`/tenant/billing/invoices/payments/${encodeURIComponent(paymentReference)}/token`, { paymentToken });

/* -------- Tenant Billing / Subscription (confirmed: auth-endpoints memory) -- */

export type TenantSubscription = {
  planName: string;
  status: string;
  billingCycle: string;
  nextBillingDate: string;
  amount: string;
  currency: string;
  maxUsers: number | null;
  maxCampuses: number | null;
};

export type TenantInvoice = {
  id: string;
  reference: string;
  amount: string;
  currency: string;
  status: string;
  createdAt: string;
  paidAt: string;
};

/** GET /tenant/billing/subscription */
export async function getTenantSubscription(): Promise<TenantSubscription | null> {
  try {
    const data = await api.get<R>('/tenant/billing/subscription');
    const d = ((data as R)?.['data'] ?? data) as R;
    const plan = (d['plan'] ?? d) as R;
    return {
      planName:        fieldOf(d, ['planName', 'name']) || fieldOf(plan, ['name', 'planName']),
      status:          fieldOf(d, ['status', 'subscriptionStatus']),
      billingCycle:    fieldOf(d, ['billingCycle', 'cycle']) || fieldOf(plan, ['billingCycle']),
      nextBillingDate: fmtDate(fieldOf(d, ['nextBillingDate', 'renewalDate', 'nextRenewal'])),
      amount:          fieldOf(d, ['amount', 'price']) || fieldOf(plan, ['price', 'amount']),
      currency:        fieldOf(d, ['currency']) || fieldOf(plan, ['currency']),
      maxUsers:        Number(fieldOf(plan, ['maxUsers'])) || null,
      maxCampuses:     Number(fieldOf(plan, ['maxCampuses'])) || null,
    };
  } catch {
    return null;
  }
}

/** GET /tenant/billing/invoices */
export async function getTenantInvoices(): Promise<TenantInvoice[]> {
  const data = await api.get<unknown>('/tenant/billing/invoices');
  return (findTableRows(data, 'invoice') as R[]).map((row) => ({
    id:        fieldOf(row, ['id', 'invoiceId']),
    reference: fieldOf(row, ['reference', 'invoiceNumber', 'paymentReference']),
    amount:    fieldOf(row, ['amount', 'total', 'totalAmount']),
    currency:  fieldOf(row, ['currency']),
    status:    fieldOf(row, ['status', 'paymentStatus']),
    createdAt: fmtDate(fieldOf(row, ['createdAt', 'invoiceDate'])),
    paidAt:    fmtDate(fieldOf(row, ['paidAt', 'paymentDate'])),
  }));
}

/** GET /tenant/billing/invoices/{invoiceId} */
export const getTenantInvoice = (invoiceId: string) =>
  api.get<TenantInvoice>(`/tenant/billing/invoices/${encodeURIComponent(invoiceId)}`);

/** POST /tenant/billing/invoices/{invoiceId}/checkout */
export const checkoutTenantInvoice = (invoiceId: string, payload?: Record<string, unknown>) =>
  api.post<{ checkoutUrl?: string; [key: string]: unknown }>(
    `/tenant/billing/invoices/${encodeURIComponent(invoiceId)}/checkout`,
    payload
  );

/** POST /tenant/billing/invoices/{invoiceId}/document */
export const generateTenantInvoiceDocument = (invoiceId: string) =>
  api.post<{ documentId?: string; [key: string]: unknown }>(
    `/tenant/billing/invoices/${encodeURIComponent(invoiceId)}/document`
  );

/** POST /tenant/billing/payments/{paymentId}/receipt */
export const getTenantBillingPaymentReceipt = (paymentId: string) =>
  api.post<{ documentId?: string; downloadUrl?: string; [key: string]: unknown }>(
    `/tenant/billing/payments/${encodeURIComponent(paymentId)}/receipt`
  );

/* -------- Tenant Documents (/tenant/documents) ----------------------- */

/** GET /tenant/documents/{documentId} */
export const getTenantDocument = (documentId: string) =>
  api.get<Record<string, unknown>>(`/tenant/documents/${encodeURIComponent(documentId)}`);

/** GET /tenant/documents/{documentId}/download */
export const downloadTenantDocument = (documentId: string) =>
  api.get<unknown>(`/tenant/documents/${encodeURIComponent(documentId)}/download`);

/** GET /tenant/documents/exports/payments */
export const exportTenantPaymentsDocument = () =>
  api.get<unknown>('/tenant/documents/exports/payments');

/* -------- Tenant Communications (/tenant/communications) ------------- */

/** POST /tenant/communications — send a communication */
export const sendTenantCommunication = (payload: Record<string, unknown>) =>
  api.post<unknown>('/tenant/communications', payload);

/** GET /tenant/communications/sent */
export const getTenantCommunicationsSent = (page = 0, size = 20) =>
  api.get<PagedResponse<Record<string, unknown>>>(`/tenant/communications/sent?page=${page}&size=${size}`);

/** GET /tenant/communications/sent/{batchId}/recipients */
export const getTenantCommunicationRecipients = (batchId: string) =>
  api.get<unknown>(`/tenant/communications/sent/${encodeURIComponent(batchId)}/recipients`);

/** GET /tenant/communications/targets/users */
export const getTenantCommunicationTargets = () =>
  api.get<unknown[]>('/tenant/communications/targets/users');

/* -------- Notification settings -------- */

export type TenantNotificationSettings = {
  subscriptionExpiryRemindersEnabled: boolean;
  subscriptionExpiryChannel: string;
  inactiveTenantRemindersEnabled: boolean;
  inactiveTenantChannel: string;
  daysBeforeExpiryPrimary: number | null;
  inactiveDaysThreshold: number | null;
};

export async function getTenantNotificationSettings(): Promise<TenantNotificationSettings | null> {
  try {
    const data = await api.get<R>('/tenant/notifications/settings');
    const d = ((data as R)?.['data'] ?? data) as R;
    return {
      subscriptionExpiryRemindersEnabled: Boolean(d['subscriptionExpiryRemindersEnabled']),
      subscriptionExpiryChannel: fieldOf(d, ['subscriptionExpiryChannel']) || 'EMAIL',
      inactiveTenantRemindersEnabled: Boolean(d['inactiveTenantRemindersEnabled']),
      inactiveTenantChannel: fieldOf(d, ['inactiveTenantChannel']) || 'EMAIL',
      daysBeforeExpiryPrimary: d['daysBeforeExpiryPrimary'] != null ? Number(d['daysBeforeExpiryPrimary']) : null,
      inactiveDaysThreshold: d['inactiveDaysThreshold'] != null ? Number(d['inactiveDaysThreshold']) : null,
    };
  } catch {
    return null;
  }
}

export async function updateTenantNotificationSettings(settings: TenantNotificationSettings): Promise<void> {
  await api.put('/tenant/notifications/settings', settings);
}

/* -------- Security settings -------- */

export type TenantSecuritySettings = {
  mfaRequired: boolean;
  captchaEnabled: boolean;
  adaptiveAuthenticationEnabled: boolean;
  rememberDeviceAllowed: boolean;
  lockAccountOnFailedAttempts: boolean;
  maxFailedLoginAttempts: number | null;
  sessionTimeoutMinutes: number | null;
  notifyAdminOnHighRiskLogin: boolean;
};

export async function getTenantSecuritySettings(): Promise<TenantSecuritySettings | null> {
  try {
    const data = await api.get<R>('/tenant/admin/security/settings');
    const d = ((data as R)?.['data'] ?? data) as R;
    return {
      mfaRequired:                    Boolean(d['mfaRequired']),
      captchaEnabled:                 Boolean(d['captchaEnabled']),
      adaptiveAuthenticationEnabled:  Boolean(d['adaptiveAuthenticationEnabled']),
      rememberDeviceAllowed:          Boolean(d['rememberDeviceAllowed']),
      lockAccountOnFailedAttempts:    Boolean(d['lockAccountOnFailedAttempts']),
      maxFailedLoginAttempts:         d['maxFailedLoginAttempts'] != null ? Number(d['maxFailedLoginAttempts']) : null,
      sessionTimeoutMinutes:          d['sessionTimeoutMinutes'] != null ? Number(d['sessionTimeoutMinutes']) : null,
      notifyAdminOnHighRiskLogin:     Boolean(d['notifyAdminOnHighRiskLogin']),
    };
  } catch {
    return null;
  }
}

export async function updateTenantSecuritySettings(settings: Partial<TenantSecuritySettings>): Promise<void> {
  await api.put('/tenant/admin/security/settings', settings);
}

/* -------- Tenant Organization (/tenant/admin/organization) --------------- */

export type TenantOrganization = {
  tenantId?: string;
  id?: string;
  name?: string;
  shortName?: string;
  legalName?: string;
  slug?: string;
  billingEmail?: string;
  countryCode?: string;
  currency?: string;
  customDomain?: string;
  customDomainVerified?: boolean;
  subDomain?: string;
  domainRoutingMode?: string;
  status?: string;
};

export type TenantOrganizationUpdatePayload = {
  name?: string;
  shortName?: string;
  legalName?: string;
  billingEmail?: string;
  countryCode?: string;
  currency?: string;
  customDomain?: string;
  subDomain?: string;
};

/** GET /tenant/admin/organization */
export const getTenantOrganization = () =>
  api.get<TenantOrganization>('/tenant/admin/organization');

/** PUT /tenant/admin/organization */
export const updateTenantOrganization = (payload: TenantOrganizationUpdatePayload) =>
  api.put<TenantOrganization>('/tenant/admin/organization', payload);

/* -------- Tenant Admin Roles (/tenant/admin/roles) ----------------------- */

export type TenantRole = {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  type?: string;
  active?: boolean;
  authorityScope?: string;
};

/** GET /tenant/admin/roles */
export async function getTenantRoles(): Promise<TenantRole[]> {
  const data = await api.get<unknown>('/tenant/admin/roles');
  return Array.isArray(data) ? (data as TenantRole[]) : findTableRows(data).map((r) => r as TenantRole);
}

/** GET /tenant/admin/roles/{roleId} */
export const getTenantRoleById = (roleId: string) =>
  api.get<TenantRole>(`/tenant/admin/roles/${encodeURIComponent(roleId)}`);

/** GET /tenant/admin/roles/code/{code} */
export const getTenantRoleByCode = (code: string) =>
  api.get<TenantRole>(`/tenant/admin/roles/code/${encodeURIComponent(code)}`);

/** POST /tenant/admin/roles */
export const createTenantRole = (payload: { code?: string; name: string; description?: string; type?: string }) =>
  api.post<TenantRole>('/tenant/admin/roles', payload);

/** PUT /tenant/admin/roles/{roleId} */
export const updateTenantRole = (roleId: string, payload: Partial<{ code: string; name: string; description: string; type: string }>) =>
  api.put<TenantRole>(`/tenant/admin/roles/${encodeURIComponent(roleId)}`, payload);

/** DELETE /tenant/admin/roles/{roleId} */
export const deleteTenantRole = (roleId: string) =>
  api.del<void>(`/tenant/admin/roles/${encodeURIComponent(roleId)}`);

/* -------- Tenant Audit (/tenant/audit) ------------------------------------ */

export type TenantAuditEvent = {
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

/** GET /tenant/audit/events/recent */
export async function getTenantAuditEventsRecent(): Promise<TenantAuditEvent[]> {
  const data = await api.get<unknown>('/tenant/audit/events/recent');
  return Array.isArray(data) ? (data as TenantAuditEvent[]) : findTableRows(data).map((r) => r as TenantAuditEvent);
}

/** GET /tenant/audit/security-events */
export const getTenantAuditSecurityEvents = () =>
  api.get<TenantAuditEvent[]>('/tenant/audit/security-events').then((d) =>
    Array.isArray(d) ? d : findTableRows(d).map((r) => r as TenantAuditEvent)
  );

/** GET /tenant/audit/events/{eventId} */
export const getTenantAuditEventById = (eventId: string) =>
  api.get<TenantAuditEvent>(`/tenant/audit/events/${encodeURIComponent(eventId)}`);

/** GET /tenant/audit/export/recent.csv */
export function tenantAuditExportUrl(): string {
  return '/bff/gw/tenant/audit/export/recent.csv';
}

/* -------- Tenant Notification Campaigns (/tenant/admin/notifications/campaigns) */

export type TenantCampaign = {
  id?: string;
  campaignId?: string;
  name?: string;
  subject?: string;
  body?: string;
  notificationType?: string;
  audienceType?: string;
  scheduledAt?: string;
  status?: string;
  sentAt?: string;
  createdAt?: string;
};

export type CreateCampaignPayload = {
  name: string;
  subject?: string;
  body?: string;
  notificationType?: string;
  audienceType?: string;
  recipientIds?: string[];
  campusId?: string;
  roleCode?: string;
  eventId?: string;
  scheduledAt?: string;
  variables?: Record<string, string>;
};

/** GET /tenant/admin/notifications/campaigns */
export async function getTenantCampaigns(): Promise<TenantCampaign[]> {
  const data = await api.get<unknown>('/tenant/admin/notifications/campaigns');
  return Array.isArray(data) ? (data as TenantCampaign[]) : findTableRows(data).map((r) => r as TenantCampaign);
}

/** POST /tenant/admin/notifications/campaigns */
export const createTenantCampaign = (payload: CreateCampaignPayload) =>
  api.post<TenantCampaign>('/tenant/admin/notifications/campaigns', payload);

/* -------- Tenant Content: Series (/tenant/admin/content/series) ---------- */

export type TenantSeries = {
  id?: string;
  seriesId?: string;
  title?: string;
  description?: string;
  slug?: string;
  bannerObjectKey?: string;
  bannerUrl?: string;
  displayOrder?: number;
  status?: string;
  publishedAt?: string;
  createdAt?: string;
};

export type SeriesPayload = {
  title: string;
  description?: string;
  slug?: string;
  bannerObjectKey?: string;
  displayOrder?: number;
};

/** GET /tenant/admin/content/series */
export async function getTenantSeries(): Promise<TenantSeries[]> {
  const data = await api.get<unknown>('/tenant/admin/content/series');
  return Array.isArray(data) ? (data as TenantSeries[]) : findTableRows(data).map((r) => r as TenantSeries);
}

/** POST /tenant/admin/content/series */
export const createTenantSeries = (payload: SeriesPayload) =>
  api.post<TenantSeries>('/tenant/admin/content/series', payload);

/** GET /tenant/admin/content/series/{seriesId} */
export const getTenantSeriesById = (seriesId: string) =>
  api.get<TenantSeries>(`/tenant/admin/content/series/${encodeURIComponent(seriesId)}`);

/** PUT /tenant/admin/content/series/{seriesId} */
export const updateTenantSeries = (seriesId: string, payload: Partial<SeriesPayload>) =>
  api.put<TenantSeries>(`/tenant/admin/content/series/${encodeURIComponent(seriesId)}`, payload);

/** DELETE /tenant/admin/content/series/{seriesId} */
export const deleteTenantSeries = (seriesId: string) =>
  api.del<unknown>(`/tenant/admin/content/series/${encodeURIComponent(seriesId)}`);

/** PATCH /tenant/admin/content/series/{seriesId}/publish */
export const publishTenantSeries = (seriesId: string) =>
  api.patch<TenantSeries>(`/tenant/admin/content/series/${encodeURIComponent(seriesId)}/publish`);

/** PATCH /tenant/admin/content/series/{seriesId}/unpublish */
export const unpublishTenantSeries = (seriesId: string) =>
  api.patch<TenantSeries>(`/tenant/admin/content/series/${encodeURIComponent(seriesId)}/unpublish`);

/* -------- Tenant Content: Sermons (/tenant/admin/content/sermons) --------- */

export type TenantSermon = {
  id?: string;
  sermonId?: string;
  seriesId?: string;
  campusId?: string;
  title?: string;
  description?: string;
  speakerName?: string;
  scriptureReference?: string;
  mediaObjectKey?: string;
  mediaUrl?: string;
  notesObjectKey?: string;
  notesUrl?: string;
  thumbnailObjectKey?: string;
  thumbnailUrl?: string;
  sermonDate?: string;
  status?: string;
  published?: boolean;
  visibility?: string;
  serviceType?: string;
  publishedAt?: string;
  createdAt?: string;
};

export type SermonPayload = {
  seriesId?: string | null;
  campusId?: string | null;
  title: string;
  description?: string;
  speakerName?: string;
  scriptureReference?: string;
  mediaObjectKey?: string | null;
  notesObjectKey?: string | null;
  thumbnailObjectKey?: string | null;
  sermonDate?: string;
  visibility?: string;
  serviceType?: string;
};

/** GET /tenant/admin/content/sermons */
export async function getTenantSermons(): Promise<TenantSermon[]> {
  const data = await api.get<unknown>('/tenant/admin/content/sermons');
  return Array.isArray(data) ? (data as TenantSermon[]) : findTableRows(data).map((r) => r as TenantSermon);
}

/** POST /tenant/admin/content/sermons */
export const createTenantSermon = (payload: SermonPayload) =>
  api.post<TenantSermon>('/tenant/admin/content/sermons', payload);

/** GET /tenant/admin/content/sermons/{sermonId} */
export const getTenantSermonById = (sermonId: string) =>
  api.get<TenantSermon>(`/tenant/admin/content/sermons/${encodeURIComponent(sermonId)}`);

/** PUT /tenant/admin/content/sermons/{sermonId} */
export const updateTenantSermon = (sermonId: string, payload: Partial<SermonPayload>) =>
  api.put<TenantSermon>(`/tenant/admin/content/sermons/${encodeURIComponent(sermonId)}`, payload);

/** DELETE /tenant/admin/content/sermons/{sermonId} */
export const deleteTenantSermon = (sermonId: string) =>
  api.del<unknown>(`/tenant/admin/content/sermons/${encodeURIComponent(sermonId)}`);

/**
 * POST /tenant/admin/content/sermons/{sermonId}/assets/{kind}
 * kind: "audio" | "video" | "notes" | "thumbnail"
 * Returns { objectKey: string } — assign to mediaObjectKey / notesObjectKey / thumbnailObjectKey.
 */
export async function uploadTenantSermonAsset(
  sermonId: string,
  kind: 'audio' | 'video' | 'notes' | 'thumbnail',
  file: File
): Promise<{ objectKey: string }> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(
    `/bff/gw/tenant/admin/content/sermons/${encodeURIComponent(sermonId)}/assets/${encodeURIComponent(kind)}`,
    { method: 'POST', body: fd, credentials: 'include' }
  );
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error((body as { message?: string })?.message || `Upload failed (${res.status})`);
  }
  return res.json() as Promise<{ objectKey: string }>;
}

/** PATCH /tenant/admin/content/sermons/{sermonId}/publish */
export const publishTenantSermon = (sermonId: string) =>
  api.patch<TenantSermon>(`/tenant/admin/content/sermons/${encodeURIComponent(sermonId)}/publish`);

/** PATCH /tenant/admin/content/sermons/{sermonId}/unpublish */
export const unpublishTenantSermon = (sermonId: string) =>
  api.patch<TenantSermon>(`/tenant/admin/content/sermons/${encodeURIComponent(sermonId)}/unpublish`);

/* -------- Tenant Content: Live Streams (/tenant/admin/content/live-streams) */

export type TenantLiveStream = {
  id?: string;
  title?: string;
  description?: string;
  playerUrl?: string;
  startAt?: string;
  endAt?: string;
  status?: string;
  visibility?: string;
  createdAt?: string;
};

export type LiveStreamPayload = {
  title: string;
  description?: string;
  playerUrl: string;
  startAt: string;
  endAt?: string | null;
  status?: string;
  visibility?: string;
};

/** GET /tenant/admin/content/live-streams?page={page} */
export const getTenantLiveStreams = (page = 0) =>
  api.get<{ content: TenantLiveStream[]; totalPages?: number; totalElements?: number }>(`/tenant/admin/content/live-streams?page=${page}`);

/** POST /tenant/admin/content/live-streams */
export const createTenantLiveStream = (payload: LiveStreamPayload) =>
  api.post<TenantLiveStream>('/tenant/admin/content/live-streams', payload);

/** PUT /tenant/admin/content/live-streams/{id} */
export const updateTenantLiveStream = (id: string, payload: LiveStreamPayload) =>
  api.put<TenantLiveStream>(`/tenant/admin/content/live-streams/${encodeURIComponent(id)}`, payload);

/** DELETE /tenant/admin/content/live-streams/{id} */
export const deleteTenantLiveStream = (id: string) =>
  api.del<unknown>(`/tenant/admin/content/live-streams/${encodeURIComponent(id)}`);

/* -------- Tenant Single Donation (/tenant/donations/{donationId}) ----- */

/** GET /tenant/donations/{donationId} */
export const getTenantDonation = (donationId: string) =>
  api.get<Record<string, unknown>>(`/tenant/donations/${encodeURIComponent(donationId)}`);

/* -------- Tenant Admin Permissions (/tenant/admin/permissions) -------- */

export type TenantPermission = {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  type?: string;
};

/** GET /tenant/admin/permissions */
export async function getTenantPermissions(): Promise<TenantPermission[]> {
  const data = await api.get<unknown>('/tenant/admin/permissions');
  return Array.isArray(data) ? (data as TenantPermission[]) : [];
}

/** GET /tenant/admin/permissions/{permissionId} */
export const getTenantPermissionById = (permissionId: string) =>
  api.get<TenantPermission>(`/tenant/admin/permissions/${encodeURIComponent(permissionId)}`);

/** GET /tenant/admin/permissions/code/{code} */
export const getTenantPermissionByCode = (code: string) =>
  api.get<TenantPermission>(`/tenant/admin/permissions/code/${encodeURIComponent(code)}`);

/* -------- Tenant Custom Domain (/tenant/admin/organization/custom-domain) */

export type CustomDomainDnsRecord = { type: string; name: string; value: string };

export type CustomDomainStatusResponse = {
  domain?: string;
  claimId?: string;
  status?: string;
  provisioningMode?: string;
  nextAction?: string;
  requiredDnsRecords?: CustomDomainDnsRecord[];
  dnsTarget?: string;
  verifiedAt?: string;
  expiresAt?: string;
  message?: string;
};

/** GET /tenant/admin/organization/custom-domain/status */
export const getTenantCustomDomainStatus = () =>
  api.get<CustomDomainStatusResponse>('/tenant/admin/organization/custom-domain/status');

/** POST /tenant/admin/organization/custom-domain/prepare */
export const prepareTenantCustomDomain = (payload: { domain: string }) =>
  api.post<CustomDomainStatusResponse>('/tenant/admin/organization/custom-domain/prepare', payload);

/** POST /tenant/admin/organization/custom-domain/{claimId}/verify */
export const verifyTenantCustomDomain = (claimId: string) =>
  api.post<CustomDomainStatusResponse>(`/tenant/admin/organization/custom-domain/${encodeURIComponent(claimId)}/verify`);

/** POST /tenant/admin/organization/custom-domain/reactivation */
export const reactivateTenantCustomDomain = () =>
  api.post<unknown>('/tenant/admin/organization/custom-domain/reactivation');

/* -------- Tenant Merchant Account (/tenant/payment-gateway/merchant-account) */

/** GET /tenant/payment-gateway/merchant-account */
export const getTenantMerchantAccount = () =>
  api.get<Record<string, unknown>>('/tenant/payment-gateway/merchant-account');

/** POST /tenant/payment-gateway/merchant-account/start */
export const startTenantMerchantAccountOnboarding = () =>
  api.post<Record<string, unknown>>('/tenant/payment-gateway/merchant-account/start');

/** POST /tenant/payment-gateway/merchant-account/submit */
export const submitTenantMerchantAccount = (payload: Record<string, unknown>) =>
  api.post<unknown>('/tenant/payment-gateway/merchant-account/submit', payload);

/* -------- Tenant Subscription Checkout (/tenant/billing/subscription/checkout) */

/** POST /tenant/billing/subscription/checkout */
export const tenantSubscriptionCheckout = (payload: { planId: string; [key: string]: unknown }) =>
  api.post<{ checkoutUrl?: string; sessionId?: string; [key: string]: unknown }>(
    '/tenant/billing/subscription/checkout',
    payload
  );

/* -------- Tenant Checkout Links (/tenant/checkout-links) -------------- */

export type TenantCheckoutLink = {
  id?: string;
  tenantId?: string;
  opaqueToken?: string;
  label?: string;
  fundId?: string;
  amount?: number;
  currency?: string;
  active?: boolean;
  createdAt?: string;
};

/** Returns stored checkout links; backend has no list endpoint (POST-only). */
export async function getTenantCheckoutLinks(): Promise<TenantCheckoutLink[]> {
  return [];
}

/** POST /tenant/checkout-links */
export const createTenantCheckoutLink = (payload: Partial<TenantCheckoutLink>) =>
  api.post<TenantCheckoutLink>('/tenant/checkout-links', payload);

/** DELETE /tenant/checkout-links/{checkoutLinkId} */
export const deleteTenantCheckoutLink = (checkoutLinkId: string) =>
  api.del<unknown>(`/tenant/checkout-links/${encodeURIComponent(checkoutLinkId)}`);

/* -------- Tenant Organization Analytics (/tenant/admin/organization/analytics) */

/** GET /tenant/admin/organization/analytics */
export const getTenantOrganizationAnalytics = () =>
  api.get<Record<string, unknown>>('/tenant/admin/organization/analytics');

/* -------- Tenant Checkout Links (/tenant/checkout-links) -------------------- */

export type CheckoutLinkPayload = {
  campusId: string;
  fundId: string;
  allowedCurrency: string;
  expiresAt: string;
};

export type CheckoutLink = {
  id?: string;
  status?: string;
  campusId?: string;
  fundId?: string;
  allowedCurrency?: string;
  expiresAt?: string;
  checkoutUrl?: string;
  qrCodeUrl?: string;
};

/** POST /tenant/checkout-links */
export const createCheckoutLink = (payload: CheckoutLinkPayload) =>
  api.post<CheckoutLink>('/tenant/checkout-links', payload);

/* -------- Visitor follow-ups (/tenant/visitor-follow-ups) ------------------- */

export type VisitorFollowUpStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type VisitorContactChannel = 'EMAIL' | 'SMS' | 'BOTH';

export type VisitorFollowUp = {
  id: string;
  visitorName: string;
  visitorEmail?: string;
  visitorPhone?: string;
  eventId?: string;
  eventTitle?: string;
  status: VisitorFollowUpStatus;
  preferredChannel?: VisitorContactChannel;
  followUpDueAt?: string;
  followUpCompletedAt?: string;
  assignedToUserId?: string;
  assignedToName?: string;
  notes?: string;
};

export type VisitorFollowUpBody = {
  visitorName: string;
  visitorEmail: string | null;
  visitorPhone: string | null;
  eventId: string | null;
  status: VisitorFollowUpStatus;
  preferredChannel: VisitorContactChannel;
  followUpDueAt: string | null;
  assignedToUserId: string | null;
  notes: string;
};

export type VisitorFollowUpOptions = {
  events: { id: string; name: string }[];
  staff: { id: string; name: string }[];
};

/** GET /tenant/visitor-follow-ups */
export const getVisitorFollowUps = (page: number, status: string, dueNow: boolean) =>
  api.get<PagedResponse<VisitorFollowUp>>(
    `/tenant/visitor-follow-ups?page=${page}&due=${dueNow}${status ? `&status=${encodeURIComponent(status)}` : ''}`
  );

/** GET /tenant/visitor-follow-ups/options */
export const getVisitorFollowUpOptions = () =>
  api.get<VisitorFollowUpOptions>('/tenant/visitor-follow-ups/options');

/** POST /tenant/visitor-follow-ups, or PUT /tenant/visitor-follow-ups/{id} when updating. A step-up challenge can come back instead of the record. */
export const saveVisitorFollowUp = (body: VisitorFollowUpBody, id?: string) =>
  id
    ? api.put<unknown>(`/tenant/visitor-follow-ups/${encodeURIComponent(id)}`, body)
    : api.post<unknown>('/tenant/visitor-follow-ups', body);

/* -------- Staff invitations (/tenant/admin/users/staff) --------------------- */

export type StaffInvitePayload = {
  email: string;
  username: string;
  displayName: string;
  phone: string;
  roleCode: string;
};

/** POST /tenant/admin/users/staff. A step-up challenge can come back instead of the result. */
export const inviteTenantStaff = (payload: StaffInvitePayload) =>
  api.post<unknown>('/tenant/admin/users/staff', payload);

