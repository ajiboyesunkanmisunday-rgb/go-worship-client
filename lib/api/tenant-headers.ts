import { createHmac, randomBytes } from 'node:crypto';

/**
 * Server-only. The headers that name a church to the API on a sign-in request,
 * signed when the shared secret is configured.
 */
export function tenantHeaders(tenantId: string, apiPath: string): Record<string, string> {
  const secret = process.env.LOGIN_HMAC_SECRET;
  if (!secret) return { 'X-Tenant-Id': tenantId };

  const timestamp = String(Date.now());
  const nonce = randomBytes(16).toString('hex');
  const canonical = `${tenantId}|${timestamp}|${nonce}|POST|${apiPath}`;
  return {
    'X-Tenant-Id': tenantId,
    'X-Tenant-Timestamp': timestamp,
    'X-Tenant-Nonce': nonce,
    'X-Tenant-Signature': createHmac('sha256', secret).update(canonical, 'utf8').digest('base64'),
  };
}
