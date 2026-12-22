import { createHash } from 'node:crypto';
import { baseCookie, REFRESH_COOKIE, REFRESH_MAX_AGE, ACCESS_COOKIE } from './session-cookie.ts';

/**
 * A sign-in reply carries two session cookies. The web server in front of a
 * custom domain accepts only about 4 KB of reply headers, and both cookies
 * together can exceed that. When they would, the refresh cookie is held here
 * and attached to the next response the same browser receives. It is keyed by a
 * hash of the access cookie, so only a browser that already holds that access
 * cookie gets it, and it is dropped once the browser sends it back.
 */

/** Reply headers the web server accepts, kept below its 4096 byte default with room for what Next.js adds. */
export const MAX_REPLY_HEADER_BYTES = 3500;

/** Room left for cookies and headers set after the session cookies. */
export const LATER_HEADER_ALLOWANCE = 700;

const HOLD_SECONDS = 5 * 60;
const MAX_HELD = 500;

type Held = { refreshToken: string; expiresAt: number };

const globalStore = globalThis as typeof globalThis & { __gwDeferredRefresh?: Map<string, Held> };
const held = (globalStore.__gwDeferredRefresh ??= new Map<string, Held>());

const keyFor = (accessToken: string) => createHash('sha256').update(accessToken).digest('hex');

/** Size in bytes of one Set-Cookie header line for the refresh cookie. */
export const refreshCookieBytes = (refreshToken: string) =>
  `Set-Cookie: ${REFRESH_COOKIE}=${refreshToken}; Max-Age=${REFRESH_MAX_AGE}; Path=/; HttpOnly; Secure; SameSite=strict\r\n`.length;

/** True when adding the refresh cookie to a reply already `usedBytes` long could pass the web server's limit. */
export const wouldOverflow = (usedBytes: number, refreshToken: string) =>
  usedBytes + refreshCookieBytes(refreshToken) + LATER_HEADER_ALLOWANCE > MAX_REPLY_HEADER_BYTES;

/** Bytes the headers of a reply take, counting each Set-Cookie line. */
export function replyHeaderBytes(headers: Headers): number {
  let total = 0;
  headers.forEach((value, name) => {
    if (name.toLowerCase() !== 'set-cookie') total += name.length + value.length + 4;
  });
  for (const line of headers.getSetCookie()) total += 'Set-Cookie: '.length + line.length + 2;
  return total;
}

export function holdRefreshToken(accessToken: string, refreshToken: string, now = Date.now()) {
  for (const [key, entry] of held) if (entry.expiresAt <= now) held.delete(key);
  if (held.size >= MAX_HELD) held.delete(held.keys().next().value as string);
  held.set(keyFor(accessToken), { refreshToken, expiresAt: now + HOLD_SECONDS * 1000 });
}

/**
 * The refresh token held for this access token, or null. When the browser
 * already sends the refresh cookie the hold ends.
 */
export function heldRefreshToken(accessToken: string | undefined, hasRefreshCookie: boolean, now = Date.now()) {
  if (!accessToken || held.size === 0) return null;
  const key = keyFor(accessToken);
  const entry = held.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now || hasRefreshCookie) {
    held.delete(key);
    return null;
  }
  return entry.refreshToken;
}

type CookieJar = { get(name: string): { value: string } | undefined };
type CookieWriter = { set(name: string, value: string, options: object): unknown };

/** Adds the held refresh cookie to a response for a browser that has not received it yet. */
export function deliverHeldRefresh(request: { cookies: CookieJar }, response: { cookies: CookieWriter }) {
  const refreshToken = heldRefreshToken(
    request.cookies.get(ACCESS_COOKIE)?.value,
    Boolean(request.cookies.get(REFRESH_COOKIE)?.value)
  );
  if (refreshToken) {
    response.cookies.set(REFRESH_COOKIE, refreshToken, { ...baseCookie, maxAge: REFRESH_MAX_AGE });
  }
}
