/** What the /bff/gw proxy accepts from a browser and hands back to it. */

/** Public endpoints that have their own route, which checks the request before the API sees it. */
const OWN_ROUTE = new Set(['public/tenants/register']);

/** The only request headers a browser may set on an API call; the proxy sets the rest itself. */
const FORWARDED_HEADERS = [
  'accept',
  'accept-language',
  'content-type',
  'user-agent',
  'x-captcha-token',
  'x-captcha-action',
  'x-captcha-ts',
  'x-captcha-nonce',
  'x-correlation-id',
  'idempotency-key',
  'if-none-match',
  'if-modified-since',
  'range',
  'last-event-id',
];

function fullyDecoded(segment: string): string | null {
  let value = segment;
  for (let pass = 0; pass < 4; pass += 1) {
    let next: string;
    try {
      next = decodeURIComponent(value);
    } catch {
      return value.includes('%') && pass === 0 ? null : value;
    }
    if (next === value) return value;
    value = next;
  }
  return null;
}

/**
 * The API path for the address segments, or null when a segment could step out
 * of the API prefix or into another endpoint, encoded or not.
 */
export function gatewayPath(segments: string[]): string | null {
  for (const segment of segments) {
    const decoded = fullyDecoded(segment);
    if (decoded === null || decoded === '' || decoded === '.' || decoded === '..') return null;
    if (/[/\\?#;\u0000-\u001f]/.test(decoded)) return null;
  }
  const path = segments.join('/');
  return OWN_ROUTE.has(path.toLowerCase()) ? null : path;
}

/**
 * Headers to send upstream. The client's address is taken only from the header
 * the web server sets, so a browser cannot name its own.
 */
export function forwardedHeaders(incoming: Headers): Headers {
  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = incoming.get(name);
    if (value !== null) headers.set(name, value);
  }
  const client = incoming.get('x-real-ip');
  if (client) {
    headers.set('X-Forwarded-For', client);
    headers.set('X-Real-IP', client);
  }
  return headers;
}

/**
 * Files come through this site's own address, so anything a browser might run
 * is sandboxed. PDF is left out because the browser's viewer needs to run.
 */
export function replyPolicy(contentType: string): Record<string, string> {
  const type = contentType.split(';')[0].trim().toLowerCase();
  if (type === 'application/json' || type === 'application/pdf') return {};
  return { 'Content-Security-Policy': "sandbox; frame-ancestors 'self'" };
}
