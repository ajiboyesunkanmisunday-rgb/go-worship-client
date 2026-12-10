import { apiUrl } from './config';
import { SITE_CHANGED_EVENT, SITE_CHANGED_HEADER } from './site-changed';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown };

async function parse(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Calls the same-origin BFF proxy. Tokens live in httpOnly cookies, so there's
 * no Authorization header here and no client-side refresh dance — the proxy
 * attaches the token, refreshes on 401, and replays the request.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, headers, ...rest } = options;

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const res = await fetch(apiUrl(path), {
    ...rest,
    credentials: 'same-origin',
    signal: rest.signal ?? AbortSignal.timeout(30000),
    headers: {
      Accept: 'application/json',
      ...(body !== undefined && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? (isFormData ? (body as FormData) : JSON.stringify(body)) : undefined,
  });

  if (res.headers.has(SITE_CHANGED_HEADER) && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SITE_CHANGED_EVENT));
  }

  const data = await parse(res);

  // Backend uses HTTP 200 with { ok: false, code: ... } for step-up flows.
  if (res.ok && data && typeof data === 'object' && (data as Record<string, unknown>)['ok'] === false) {
    const errData = data as Record<string, unknown>;
    const code = String(errData['code'] ?? 'API_ERROR');
    // MFA_REQUIRED is a step-up challenge, not an error — return the data so
    // the caller can detect it with isStepUpChallenge and show the TOTP dialog.
    if (code === 'MFA_REQUIRED') return data as T;
    throw new ApiError(String(errData['message'] ?? 'Request failed'), res.status, data);
  }

  if (!res.ok) {
    const errBody = data;
    const message =
      (errBody && typeof errBody === 'object' && 'message' in errBody
        ? String((errBody as { message: unknown }).message)
        : null) ?? `Request failed (${res.status})`;

    if (res.status === 403 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gw:forbidden'));
    }

    // Session expired — redirect to login with the appropriate reason flag so
    // the login page can show the right banner.
    // The MFA session and code authenticate /auth/mfa/*; a 401 there is a failed
    // verification, never an expired login.
    if (res.status === 401 && typeof window !== 'undefined' && !path.startsWith('/auth/mfa/')) {
      const code =
        errBody && typeof errBody === 'object' && 'code' in errBody
          ? String((errBody as { code: unknown }).code)
          : null;
      const reason = code === 'IDLE_TIMEOUT' ? 'idle' : 'unauthorized';
      // Derive the portal login path from the current URL pathname.
      const { pathname } = window.location;
      let loginPath = '/auth/login';
      if (pathname.startsWith('/system'))             loginPath = '/system/login';
      else if (pathname.startsWith('/ministry-admin')) loginPath = '/ministry-admin/login';
      else if (pathname.startsWith('/ministry'))       loginPath = '/ministry/login';
      else if (pathname.startsWith('/sermon-admin'))   loginPath = '/sermon-admin/login';
      else if (pathname.startsWith('/group-leader'))   loginPath = '/group-leader/login';

      if (reason === 'idle') {
        // Let the IdleTimeout component show the countdown before redirecting,
        // mirroring the DO deployment behaviour where the user can click Stay.
        window.dispatchEvent(new CustomEvent('gw:session-expired'));
      } else if (pathname !== loginPath) {
        // Skip redirect when already on the login page — preflight calls on the
        // login form can return 401 for unauthenticated users; redirecting from
        // login back to login causes a continuous page-reload loop.
        window.location.replace(`${loginPath}?reason=${reason}`);
      }
      // Throw so the caller's error boundary handles the in-flight state.
      throw new ApiError(message, res.status, errBody);
    }

    throw new ApiError(message, res.status, errBody);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, o?: RequestOptions) =>
    apiFetch<T>(path, { ...o, method: 'GET' }),
  post: <T>(path: string, body?: unknown, o?: RequestOptions) =>
    apiFetch<T>(path, { ...o, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, o?: RequestOptions) =>
    apiFetch<T>(path, { ...o, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, o?: RequestOptions) =>
    apiFetch<T>(path, { ...o, method: 'PATCH', body }),
  del: <T>(path: string, o?: RequestOptions) =>
    apiFetch<T>(path, { ...o, method: 'DELETE' }),
};
