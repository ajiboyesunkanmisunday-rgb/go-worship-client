/**
 * Sign-in replies carry session tokens, which page scripts must never receive.
 * Returns the reply body without them; anything that is not a JSON object is
 * returned unchanged.
 */
export function withoutSessionTokens(body: string): string {
  let reply: unknown;
  try {
    reply = JSON.parse(body);
  } catch {
    return body;
  }
  if (!reply || typeof reply !== 'object' || Array.isArray(reply)) return body;
  const fields = reply as Record<string, unknown>;
  delete fields.accessToken;
  delete fields.refreshToken;
  return JSON.stringify(fields);
}
