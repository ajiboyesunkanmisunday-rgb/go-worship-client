/**
 * Google only accepts sign-in from web addresses listed in its console, and a
 * church's own address (a subdomain or a custom domain) cannot be listed one by
 * one. Sign-in therefore runs in a small window on the platform's registered
 * address, which hands Google's credential back to the church page that opened it.
 */

/** An address of the platform's own that is registered with Google for the client the API verifies. */
export const CENTRAL_SIGN_IN_ORIGIN = 'https://app.go-worship.com';

export const GOOGLE_CREDENTIAL_MESSAGE = 'gw-google-credential';

const STATE = /^[a-f0-9]{32}$/;

export function isSignInState(value: unknown): value is string {
  return typeof value === 'string' && STATE.test(value);
}

/** A fresh value that ties one click on a church page to the credential it gets back. */
export function newSignInState(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The address of a page as an origin, or null unless it is a plain https address with no port, path or login. */
export function parseChurchOrigin(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && url.origin === raw && !url.port ? url.origin : null;
  } catch {
    return null;
  }
}

/** Where a church page opens the sign-in window. */
export function signInWindowAddress(churchOrigin: string, state: string): string {
  const query = new URLSearchParams({ origin: churchOrigin, state });
  return `${CENTRAL_SIGN_IN_ORIGIN}/google-popup?${query}`;
}

/** The value Google copied into the credential from the sign-in request, or null. */
export function credentialNonce(idToken: string): string | null {
  const payload = idToken.split('.')[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof claims.nonce === 'string' ? claims.nonce : null;
  } catch {
    return null;
  }
}

/**
 * The credential in a message from the sign-in window, or null when the message
 * is anything else: from another address or window, for another sign-in, or
 * carrying a credential that was not requested by this one.
 */
export function credentialFromMessage(
  message: { origin: string; source: unknown; data: unknown },
  expected: { source: unknown; state: string }
): string | null {
  if (message.origin !== CENTRAL_SIGN_IN_ORIGIN || message.source !== expected.source) return null;
  const data = message.data as { type?: unknown; state?: unknown; idToken?: unknown } | null;
  if (!data || data.type !== GOOGLE_CREDENTIAL_MESSAGE || data.state !== expected.state) return null;
  if (typeof data.idToken !== 'string' || credentialNonce(data.idToken) !== expected.state) return null;
  return data.idToken;
}
