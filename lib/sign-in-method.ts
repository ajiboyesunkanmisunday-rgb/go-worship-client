/**
 * Which two-step verification method the code screen opens with.
 *
 * The server stores each person's default method but leaves it out of the
 * sign-in response, so the browser remembers the last one it saw per account.
 */

/** The methods the code screen always lists, in order. */
export const CODE_METHODS = ['TOTP', 'OTP_EMAIL', 'OTP_SMS'];

const SIGNING_IN = 'gw.signing-in';
const DEFAULTS = 'gw.default-methods';

/** The person's own default where it can be used, otherwise the authenticator app. */
export function openingMethod(allowed: string[], preferred?: string | null): string {
  if (preferred && allowed.includes(preferred)) return preferred;
  return CODE_METHODS.find((method) => allowed.includes(method)) ?? allowed[0] ?? 'TOTP';
}

// A fingerprint, so that email addresses are not left in the browser.
function fingerprint(email: string): string {
  let hash = 0x811c9dc5;
  for (const char of email.trim().toLowerCase()) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

function readDefaults(): Record<string, string> {
  return JSON.parse(localStorage.getItem(DEFAULTS) ?? '{}');
}

/**
 * Notes who is signing in and returns the default remembered for them.
 * Call without an email when the address is unknown, as with Google sign-in.
 */
export function noteSignIn(email?: string): string | null {
  try {
    if (!email) {
      localStorage.removeItem(SIGNING_IN);
      return null;
    }
    const account = fingerprint(email);
    localStorage.setItem(SIGNING_IN, account);
    return readDefaults()[account] ?? null;
  } catch {
    // Storage can be blocked; the code screen then opens on the authenticator app.
    return null;
  }
}

/** Remembers the signed-in person's default, as last read from the server. */
export function rememberDefaultMethod(method: string | null | undefined): void {
  try {
    const account = localStorage.getItem(SIGNING_IN);
    if (!account) return;
    const defaults = readDefaults();
    if (method && method !== 'NONE') defaults[account] = method;
    else delete defaults[account];
    localStorage.setItem(DEFAULTS, JSON.stringify(defaults));
  } catch {
    // Without storage there is nowhere to remember it.
  }
}

/** The default remembered for whoever signed in on this browser, if the server has told us. */
export function rememberedDefaultMethod(): string | null {
  try {
    const account = localStorage.getItem(SIGNING_IN);
    return account ? (readDefaults()[account] ?? null) : null;
  } catch {
    return null;
  }
}

/**
 * The id of an emailed or texted code, which verifying it requires. The server
 * puts it inside `payloadJson` as JSON text.
 */
export function sentCodeId(
  response: { tokenId?: string | null; payloadJson?: string | { tokenId?: string } | null } | null | undefined
): string {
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
