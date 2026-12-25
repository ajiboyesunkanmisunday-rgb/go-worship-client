/** Checks made on every call to /bff before it reaches a route. */

/** A browser names the site a request comes from; a change must come from this one. */
export function crossSiteChange(method: string, origin: string | null, host: string | null): boolean {
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS' || origin === null) return false;
  try {
    return new URL(origin).host.toLowerCase() !== (host ?? '').toLowerCase();
  } catch {
    return true;
  }
}

/** Calls allowed from one address in a minute, on routes that try secrets or send email. */
const LIMITS: Record<string, number> = {
  '/bff/auth/login': 30,
  '/bff/auth/google': 30,
  '/bff/auth/mfa/begin': 8,
  '/bff/auth/mfa/verify': 12,
  '/bff/auth/forgot-password': 6,
  '/bff/auth/reset-password': 8,
  '/bff/auth/first-login': 10,
  '/bff/auth/first-login/complete': 10,
  '/bff/auth/register': 6,
  '/bff/auth/register-tenant': 4,
};

const WINDOW_MS = 60_000;
const MOST_TRACKED = 10_000;

/** Counts are held in this server's memory, which suits the single web container. */
export function rateLimiter(now: () => number = Date.now) {
  const windows = new Map<string, { started: number; calls: number }>();
  /** Seconds to wait before trying again, or 0 when the call may go ahead. */
  return (path: string, address: string | null): number => {
    const limit = LIMITS[path.replace(/\/+$/, '')];
    if (!limit || !address) return 0;
    const time = now();
    const key = `${address} ${path}`;
    let window = windows.get(key);
    if (!window || time - window.started >= WINDOW_MS) {
      if (windows.size >= MOST_TRACKED) windows.clear();
      window = { started: time, calls: 0 };
      windows.set(key, window);
    }
    window.calls += 1;
    return window.calls > limit ? Math.ceil((window.started + WINDOW_MS - time) / 1000) : 0;
  };
}
