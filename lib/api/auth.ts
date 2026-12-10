import { api, ApiError } from './client';

/** Endpoints from the Go-Worship backend (auth, self-service, MFA). */

export type LoginRequest = {
  email: string;
  password: string;
  captchaToken: string;
  rememberMe?: boolean;
  tenantId?: string | null;
  /** Web address of the church the account belongs to; omit for platform accounts. */
  church?: string;
};

export type CompleteFirstLoginRequest = {
  challengeToken: string;
  newPassword: string;
  confirmPassword: string;
  rememberMe?: boolean;
  tenantId?: string | null;
};

export type LoginResponse = {
  ok?: boolean;
  nextAction?: 'NONE' | 'MFA_REQUIRED' | 'MFA_ENROLLMENT_REQUIRED' | 'PASSWORD_CHANGE_REQUIRED' | 'ACCOUNT_ACTIVATION_REQUIRED' | 'INVALID';
  // PASSWORD_CHANGE_REQUIRED
  passwordChangeRequired?: boolean;
  challengeToken?: string | null;
  expiresInSeconds?: number | null;
  tenantId?: string | null;
  username?: string;
  message?: string;
  // Success
  userType?: string | null;
  roles?: string[];
  authLevel?: string | null;
  mfa?: { enabled?: boolean; optionalSetup?: boolean } | null;
  // MFA_REQUIRED
  mfaRequired?: boolean;
  mfaSessionId?: string | null;
  allowedMethods?: string[];
  primaryFactor?: string | null;
  // MFA_ENROLLMENT_REQUIRED
  mfaEnrollmentRequired?: boolean;
  eligibleMethods?: string[];
  // ACCOUNT_ACTIVATION_REQUIRED
  activationRequired?: boolean;
};

async function authRoute<T>(path: string, body?: unknown, attempt = 0): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 1500));
      return authRoute<T>(path, body, attempt + 1);
    }
    throw new ApiError('Could not reach the server. Please check your connection and try again.', 0, null);
  }
  if ((res.status === 502 || res.status === 503) && attempt < 2) {
    await new Promise((r) => setTimeout(r, 1500));
    return authRoute<T>(path, body, attempt + 1);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      data?.message ?? (res.status === 502 || res.status === 503
        ? 'Service temporarily unavailable. Please try again in a moment.'
        : 'Request failed'),
      res.status,
      data,
    );
  }
  return data as T;
}

export const login = (payload: LoginRequest) =>
  authRoute<LoginResponse>('/bff/auth/login', payload);

export type GoogleLoginRequest = {
  idToken: string;
  captchaToken: string;
  rememberMe?: boolean;
};

export const googleLogin = (payload: GoogleLoginRequest) =>
  authRoute<LoginResponse>('/bff/auth/google', payload);

export const logout = () => authRoute<{ ok: true }>('/bff/auth/logout');

/** GET /bff/auth/roles. The signed-in user's roles, for choosing which portal links to show. */
export async function getSessionRoles(): Promise<string[]> {
  const res = await fetch('/bff/auth/roles', { credentials: 'same-origin' });
  if (!res.ok) throw new ApiError('Could not load your roles.', res.status, null);
  const body = (await res.json()) as { roles?: string[] };
  return body.roles ?? [];
}

export const completeFirstLogin = (payload: CompleteFirstLoginRequest) =>
  authRoute<{ ok: true; roles: string[] }>(
    '/bff/auth/first-login/complete',
    payload
  );

export type ConsumeFirstLoginResponse = {
  ok: boolean;
  tenantId?: string | null;
  nextAction?: string | null;
  loginUrl?: string | null;
  loginPath: '/system/login' | '/auth/login';
};

/** POST /bff/auth/first-login/consume — exchanges a single-use provisioning link token. */
export const consumeFirstLoginToken = (token: string) =>
  authRoute<ConsumeFirstLoginResponse>('/bff/auth/first-login/consume', { token });

/* ---------------- Login MFA (no session yet) ---------------- */

export type MfaBeginRequest = {
  mfaSessionId: string;
  method: string;
};

export type MfaBeginResponse = {
  /** For OTP_EMAIL/SMS: the token the verify call needs. */
  tokenId?: string | null;
  /** For TOTP: "ENTER_TOTP" */
  challengeType?: string | null;
  payloadJson?: { tokenId?: string } | null;
};

export type MfaVerifyRequest = {
  mfaSessionId: string;
  method: string;
  code: string;
  /** OTP_EMAIL/SMS only — from the begin response. */
  tokenId?: string | null;
  rememberMe?: boolean;
};

export type MfaVerifyResponse = {
  ok: boolean;
  userType?: string | null;
  roles?: string[];
  authLevel?: string | null;
};

/** ARM a login-MFA challenge (step after login returns mfaRequired). */
export const beginLoginMfa = (payload: MfaBeginRequest) =>
  authRoute<MfaBeginResponse>('/bff/auth/mfa/begin', payload);

/** VERIFY the login-MFA code and complete the login (sets cookies). */
export const verifyLoginMfa = (payload: MfaVerifyRequest) =>
  authRoute<MfaVerifyResponse>('/bff/auth/mfa/verify', payload);

/* ---------------- Password recovery ---------------- */

export const forgotPassword = (email: string, captchaToken: string, church?: string) =>
  authRoute<{ ok: true }>('/bff/auth/forgot-password', { email, captchaToken, church });

export const resetPassword = (token: string, newPassword: string, tenantId?: string | null) =>
  authRoute<{ ok: true }>('/bff/auth/reset-password', { token, newPassword, tenantId });

export const changePassword = (
  currentPassword: string,
  newPassword: string,
  _confirmPassword?: string
) =>
  api.post('/auth/password/change', {
    currentPassword,
    newPassword,
  });

/* ---------------- Self profile ---------------- */

/** SelfProfileResponse, returned by GET and PUT /self/profile and the avatar upload. */
type SelfProfile = {
  id?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
  preferredLocale?: string;
  preferredTimezone?: string;
  marketingOptIn?: boolean;
  avatarPath?: string;
};

/** The API stores a single name; the screens show it as first and last names. */
export type Profile = SelfProfile & {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  mobilePhone?: string;
  /** Set only when `avatarPath` is an address a browser can load, not a storage key. */
  avatarUrl?: string;
};

function toProfile(stored: SelfProfile): Profile {
  const [firstName = '', ...otherNames] = (stored.fullName ?? '').trim().split(/\s+/);
  const path = stored.avatarPath ?? '';
  return {
    ...stored,
    firstName,
    lastName: otherNames.join(' '),
    displayName: stored.fullName,
    mobilePhone: stored.phone,
    avatarUrl: /^(https:\/\/|\/(?!\/))/i.test(path) ? path : undefined,
  };
}

export const getProfile = () => api.get<SelfProfile>('/self/profile').then(toProfile);

/**
 * PUT /self/profile. The stored values are sent along with the changes, so a
 * field the calling screen does not edit is not cleared.
 */
export async function updateProfile(changes: Partial<Profile>): Promise<Profile> {
  const current = await getProfile();
  const renamed = changes.firstName !== undefined || changes.lastName !== undefined;
  const fullName = renamed
    ? [changes.firstName ?? current.firstName, changes.lastName ?? current.lastName]
        .filter(Boolean)
        .join(' ')
    : (changes.fullName ?? current.fullName);

  const saved = await api.put<SelfProfile>('/self/profile', {
    fullName,
    email: changes.email ?? current.email,
    phone: changes.mobilePhone ?? changes.phone ?? current.phone,
    jobTitle: current.jobTitle,
    department: current.department,
    preferredLocale: current.preferredLocale,
    preferredTimezone: current.preferredTimezone,
    marketingOptIn: current.marketingOptIn,
  });
  return toProfile(saved);
}

/* ---------------- Active sessions (confirmed: DO chunk) ---------------- */

export type SessionInfo = {
  id?: string;
  sessionId?: string;
  deviceInfo?: string;
  ipAddress?: string;
  lastActive?: string;
  createdAt?: string;
  current?: boolean;
};

export const listSessions = () => api.get<SessionInfo[]>('/self/sessions');
export const revokeSession = (id: string) =>
  api.post(`/self/sessions/${id}/revoke`);

/* ---------------- MFA self-service (Bearer via /bff/gw) ---------------- */

export type MfaSettings = {
  mfaEnabled: boolean;
  preferredMethod: string | null;
  enrolledMethods: string[];
  totpEnrolled: boolean;
  otpEmailAvailable: boolean;
  eligibleMethods: string[];
};

export type MfaSettingsResponse = {
  ok: boolean;
  code?: string;
  data: MfaSettings;
};

export const getMfaSettings = () =>
  api.get<MfaSettingsResponse>('/self/security/mfa');

/* ---- Enrollment ---- */

export type EnrollBeginRequest = {
  method: 'OTP_EMAIL' | 'TOTP';
};

export type OtpEmailEnrollBeginResponse = {
  tokenId?: string;
  method: string;
};

export type TotpEnrollBeginResponse = {
  secret?: string;
  otpauthUri?: string;
  method: string;
};

export const beginMfaEnrollment = (payload: EnrollBeginRequest) =>
  api.post<OtpEmailEnrollBeginResponse | TotpEnrollBeginResponse>(
    '/self/security/mfa/enrollment/begin',
    payload
  );

export type OtpEmailEnrollCompleteRequest = {
  method: 'OTP_EMAIL';
  tokenId: string;
  code: string;
};

export type TotpEnrollCompleteRequest = {
  method: 'TOTP';
  secret: string;
  code: string;
  makePreferred?: boolean;
};

export const completeEmailMfaEnrollment = (
  payload: OtpEmailEnrollCompleteRequest
) => api.post('/self/security/mfa/enrollment/complete', payload);

export const completeTotpMfaEnrollment = (
  payload: TotpEnrollCompleteRequest
) => api.post('/self/security/mfa/enrollment/complete', payload);

/* ---- Preferences ---- */

export type MfaPreferencesRequest = {
  enabled: boolean;
  preferredMethod?: string | null;
};

export const updateMfaPreferences = (payload: MfaPreferencesRequest) =>
  api.put('/self/security/mfa/preferences', payload);

/* ---- Disable ---- */

export const disableMfaEnrollment = (method: string) =>
  // TN-034: collection shows GET with body — almost certainly a typo; using
  // POST (sendable, consistent with all sibling enrollment endpoints).
  // Flagged to backend (docs/backend-issues.md).
  api.post('/self/security/mfa/enrollment/disable', { method });

/* ---------------- Step-up MFA for sensitive actions ---------------- */

/**
 * Response shape when a protected write returns 200 with ok:false and
 * code:"MFA_REQUIRED" (step-up, not enrollment-required).
 */
export type StepUpMfaChallengeResponse = {
  ok: false;
  code: 'MFA_REQUIRED';
  mfaSessionId: string;
  allowedMethods: string[];
  pendingActionId: string;
  nextAction: { type: string; path: string };
};

/** Detect the step-up MFA response from any provisioning/sensitive-action call. */
export function isStepUpChallenge(data: unknown): data is StepUpMfaChallengeResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as Record<string, unknown>).ok === false &&
    (data as Record<string, unknown>).code === 'MFA_REQUIRED'
  );
}

export type StepUpBeginRequest = {
  mfaSessionId: string;
  method: string;
};

export type StepUpBeginResponse = {
  method?: string;
  mfaSessionId?: string;
  tokenId?: string | null;
  payloadJson?: string | { tokenId?: string } | null;
};

export type StepUpVerifyRequest = {
  mfaSessionId: string;
  method: string;
  /** OTP_EMAIL / OTP_SMS only: the tokenId returned by begin. */
  tokenId?: string;
  code: string;
};

export type StepUpVerifyResponse = {
  ok?: boolean;
  verified?: boolean;
  message?: string;
};

/** Begin a step-up challenge (authenticated, via /bff/gw). */
export const stepUpBeginMfa = (payload: StepUpBeginRequest) =>
  api.post<StepUpBeginResponse>('/auth/mfa/begin', payload);

/**
 * Verify a step-up challenge (authenticated, via /bff/gw). The backend links the
 * pending action to mfaSessionId and completes it itself; the body must not
 * carry pendingActionId.
 */
export const stepUpVerifyMfa = (payload: StepUpVerifyRequest) =>
  api.post<StepUpVerifyResponse>('/auth/mfa/verify', payload);

export function stepUpTokenId(response: StepUpBeginResponse | null | undefined): string {
  if (!response) return '';
  if (typeof response.tokenId === 'string') return response.tokenId;
  try {
    const payload =
      typeof response.payloadJson === 'string' ? JSON.parse(response.payloadJson) : response.payloadJson;
    return payload && typeof payload.tokenId === 'string' ? payload.tokenId : '';
  } catch {
    return '';
  }
}

/* ---------------- Public registration ---------------- */

/** TN-001A/B  POST /api/v1/public/tenants/register (via /bff/auth/register-tenant). */
export type TenantRegistration = {
  tenant: {
    name: string;
    shortName?: string;
    slug: string;
    legalName?: string;
    billingEmail: string;
    /** Bare subdomain label, e.g. "rccgros" → rccgros.go-worship.com. Null when customDomain is set. */
    subDomain?: string | null;
    /** Full custom domain, e.g. "worship.rccg.org". Null when subDomain is set. */
    customDomain?: string | null;
    countryCode?: string;
    currency?: string;
  };
  adminEmail: string;
  rawPassword: string;
  confirmPassword: string;
  displayName: string;
  phone?: string;
  captchaToken: string;
};

export const registerTenant = (payload: TenantRegistration) =>
  authRoute<{ ok: true }>('/bff/auth/register-tenant', payload);

/* -------- Self password / security summary -------- */

/** GET /self/password/status */
export const getSelfPasswordStatus = () =>
  api.get<Record<string, unknown>>('/self/password/status');

/** GET /self/security/summary */
export const getSelfSecuritySummary = () =>
  api.get<Record<string, unknown>>('/self/security/summary');

/** GET /self/security/mfa/push/{challengeId}/status */
export type MfaPushStatusResponse = {
  ok: boolean;
  challengeId: string;
  status: string;
  message: string;
};

export const getMfaPushStatus = (challengeId: string) =>
  api.get<MfaPushStatusResponse>(`/self/security/mfa/push/${encodeURIComponent(challengeId)}/status`);

/** POST /self/profile/avatar (multipart) */
export async function uploadSelfAvatar(file: File): Promise<Profile> {
  const fd = new FormData();
  fd.append('avatar', file);
  const res = await fetch('/bff/gw/self/profile/avatar', {
    method: 'POST',
    body: fd,
    credentials: 'include',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error((body as Record<string, unknown>)?.message as string || `Upload failed (${res.status})`);
  }
  return toProfile((await res.json()) as SelfProfile);
}

/* -------- Auth token / policy / status -------- */

/**
 * Renews the session and tells the API the person is still active. The tokens
 * stay in httpOnly cookies; the BFF answers this call itself.
 */
export const continueSession = () => api.post<{ ok: boolean }>('/auth/refresh', {});

/** GET /auth/password-policy/max-age */
export const getPasswordPolicyMaxAge = () =>
  api.get<Record<string, unknown>>('/auth/password-policy/max-age');

/** GET /auth/status */
export const getAuthStatus = () =>
  api.get<Record<string, unknown>>('/auth/status');

/* -------- Guest user flow (auth-endpoints memory) -------- */

/** POST /bff/auth/guest/otp/start — sends OTP to the email, returns tokenId */
export const startGuestOtp = (email: string, captchaToken: string) =>
  authRoute<{ tokenId?: string; sessionId?: string; ok: boolean }>(
    '/bff/auth/guest/otp/start',
    { email, captchaToken }
  );

/** POST /bff/auth/guest/otp/verify — verifies OTP, sets guest session cookie */
export const verifyGuestOtp = (email: string, tokenId: string, code: string) =>
  authRoute<{ ok: boolean; userType?: string }>(
    '/bff/auth/guest/otp/verify',
    { email, tokenId, code }
  );

/* -------- In-App Communications (/in-app/communications) --------------- */

export type InAppCommunicationType = 'MESSAGE' | 'NOTIFICATION' | 'CHAT';

export type InAppDeliveryStatus =
  | 'QUEUED'
  | 'PUBLISHED'
  | 'DELIVERED'
  | 'PARTIALLY_DELIVERED'
  | 'FAILED';

export type InAppCommunication = {
  id: string;
  receiptId?: string;
  batchId?: string;
  conversationId?: string;
  type: InAppCommunicationType;
  senderTenantId?: string;
  senderUserId?: string;
  senderDisplayName: string;
  subject?: string;
  body: string;
  actionUrl?: string;
  deliveryStatus?: InAppDeliveryStatus;
  createdAt: string;
  deliveredAt?: string;
  readAt?: string;
  read: boolean;
};

export type InAppConversation = {
  id: string;
  type?: 'SYSTEM_TENANT' | 'TENANT_CUSTOMER' | 'TENANT_GUEST';
  channel?: 'CHAT' | 'MESSAGE';
  subject?: string;
  closed: boolean;
  lastMessageAt: string;
  unreadCount: number;
  sent?: boolean;
  received?: boolean;
  organization?: string;
};

export type InAppCommunicationSummary = {
  unreadMessages: number;
  unreadNotifications: number;
  unreadChats: number;
  totalUnread: number;
};

/** GET /in-app/communications/inbox */
export const getInAppInbox = (type?: InAppCommunicationType) =>
  api.get<InAppCommunication[]>(
    `/in-app/communications/inbox${type ? `?type=${type}` : ''}`,
  );

/** GET /in-app/communications/summary */
export const getInAppSummary = () =>
  api.get<InAppCommunicationSummary>('/in-app/communications/summary');

/** PATCH /in-app/communications/receipts/{receiptId}/read */
export const markInAppReceiptRead = (receiptId: string) =>
  api.patch<unknown>(`/in-app/communications/receipts/${encodeURIComponent(receiptId)}/read`);

/** PATCH /in-app/communications/receipts/{receiptId}/unread */
export const markInAppReceiptUnread = (receiptId: string) =>
  api.patch<unknown>(`/in-app/communications/receipts/${encodeURIComponent(receiptId)}/unread`);

/** PATCH /in-app/communications/receipts/{receiptId}/archive */
export const archiveInAppReceipt = (receiptId: string) =>
  api.patch<unknown>(`/in-app/communications/receipts/${encodeURIComponent(receiptId)}/archive`);

/** GET /in-app/communications/conversations */
export const getInAppConversations = () =>
  api.get<InAppConversation[]>('/in-app/communications/conversations');

/** POST /in-app/communications/conversations/{conversationId}/messages */
export const sendInAppMessage = (conversationId: string, payload: { body: string }) =>
  api.post<InAppCommunication>(`/in-app/communications/conversations/${encodeURIComponent(conversationId)}/messages`, payload);

/** GET /in-app/communications/events/upcoming */
export const getInAppUpcomingEvents = () =>
  api.get<unknown[]>('/in-app/communications/events/upcoming');

/** GET /in-app/communications/conversations/{conversationId} (returns messages) */
export const getInAppConversation = (conversationId: string) =>
  api.get<InAppCommunication[]>(`/in-app/communications/conversations/${encodeURIComponent(conversationId)}`);

/** GET /in-app/communications/targets?type={type} */
export const getInAppConversationTargets = (type: 'CHAT' | 'MESSAGE') =>
  api.get<{ id: string; label: string; category: string; organization?: string; teamLabel?: string }[]>(
    `/in-app/communications/targets?type=${type}`
  );

/** POST /in-app/communications/conversations — start a new conversation. Replies with what was sent. */
export const startInAppConversation = (payload: {
  type: 'CHAT' | 'MESSAGE';
  recipientId: string;
  body: string;
  subject?: string;
}) => api.post<{ conversationId?: string }>('/in-app/communications/conversations', payload);

export type EventNotificationPreference = {
  eventNotificationsEnabled?: boolean;
};

/** GET /in-app/communications/events/notification-preference */
export const getInAppEventNotificationPreference = () =>
  api.get<EventNotificationPreference>('/in-app/communications/events/notification-preference');

/** PUT /in-app/communications/events/notification-preference */
export const updateInAppEventNotificationPreference = (payload: EventNotificationPreference) =>
  api.put<EventNotificationPreference>('/in-app/communications/events/notification-preference', payload);

/**
 * Open the in-app communications SSE stream using fetch (not EventSource).
 * EventSource cannot send an Authorization header; fetch through the BFF proxy handles auth.
 * GET /in-app/communications/stream
 */
export async function streamInAppCommunications(
  signal: AbortSignal,
  onEvent: (data: string) => void,
  onConnected?: () => void
): Promise<void> {
  const res = await fetch('/bff/gw/in-app/communications/stream', {
    headers: { Accept: 'text/event-stream' },
    credentials: 'same-origin',
    signal,
    redirect: 'error',
  });
  if (res.status === 401) throw new Error('UNAUTHORIZED');
  if (!res.ok || !res.body) throw new Error('Communication stream unavailable.');
  onConnected?.();
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.startsWith('data:')) onEvent(line.slice(5).trim());
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

/* -------- Auth utility endpoints -------- */

/** GET /auth/captcha/site-key */
export const getAuthCaptchaSiteKey = () =>
  api.get<{ siteKey?: string; [key: string]: unknown }>('/auth/captcha/site-key');

/** GET /auth/routes */
export const getAuthRoutes = () =>
  api.get<Record<string, unknown>>('/auth/routes');

/* -------- Public central authentication -------- */

export type CentralAuthContextResponse = {
  contextReference?: string;
  tenantDomain?: string;
  returnPath?: string;
  entryPoint?: string;
  expiresAt?: string;
};

export type CentralAuthStartRequest = {
  returnPath?: string;
  entryPoint: string;
};

export type CentralAuthStartResponse = {
  authenticationUrl?: string;
  expiresAt?: string;
};

/** GET /public/auth/central/contexts/{contextReference} */
export const getPublicAuthCentralContext = (contextReference: string) =>
  api.get<CentralAuthContextResponse>(
    `/public/auth/central/contexts/${encodeURIComponent(contextReference)}`
  );

/** POST /public/auth/central/start */
export const startPublicAuthCentral = (payload: CentralAuthStartRequest) =>
  api.post<CentralAuthStartResponse>('/public/auth/central/start', payload);

/** POST /public/auth/central/workspace-context?workspace=<slug> */
export const getPublicAuthCentralWorkspaceContext = (workspace: string) =>
  api.post<CentralAuthContextResponse>(
    `/public/auth/central/workspace-context?workspace=${encodeURIComponent(workspace)}`
  );

/** POST /public/auth/central/custom-domain-context — accepts ?ref= or ?claimId= */
export const getPublicAuthCentralCustomDomainContext = (params?: { ref?: string; claimId?: string; workspace?: string }) => {
  const qs = new URLSearchParams();
  if (params?.ref) qs.set('ref', params.ref);
  if (params?.claimId) qs.set('claimId', params.claimId);
  if (params?.workspace) qs.set('workspace', params.workspace);
  const q = qs.toString();
  return api.post<CentralAuthContextResponse>(
    `/public/auth/central/custom-domain-context${q ? `?${q}` : ''}`
  );
};

/* -------- Live Chat profiles (/in-app/communications/chat-profiles) ---------- */

export type ChatProfileOption = { id: string; label: string };

export type ChatProfile = {
  displayName: string;
  teamLabel?: string;
  greeting?: string;
};

/** GET /in-app/communications/chat-profiles — staff accounts whose chat profile the caller may manage. */
export const getChatProfileOptions = () =>
  api.get<ChatProfileOption[]>('/in-app/communications/chat-profiles');

/** GET /in-app/communications/chat-profiles/{userId} — empty when the account has no profile yet. */
export const getChatProfile = (userId: string) =>
  api.get<ChatProfile | null>(`/in-app/communications/chat-profiles/${encodeURIComponent(userId)}`);

/** PUT /in-app/communications/chat-profiles/{userId} */
export const saveChatProfile = (userId: string, profile: ChatProfile) =>
  api.put<unknown>(`/in-app/communications/chat-profiles/${encodeURIComponent(userId)}`, profile);

/** DELETE /in-app/communications/chat-profiles/{userId} */
export const deleteChatProfile = (userId: string) =>
  api.del<unknown>(`/in-app/communications/chat-profiles/${encodeURIComponent(userId)}`);

