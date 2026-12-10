export type TokenPair = { accessToken: string; refreshToken: string };

/** How long a renewal is handed to requests that still carry the old refresh token. */
const SHARE_MS = 30_000;

const renewals = new Map<string, { pair: Promise<TokenPair | null>; settledAt?: number }>();

/**
 * Exchanges a refresh token for a new token pair. The API retires a refresh
 * token on first use, so requests that find the session expired at the same
 * time share one exchange. Resolves to null when the API refuses or cannot be
 * reached; a failed exchange is not shared with later requests.
 */
export function renewSession(
  refreshToken: string,
  exchange: () => Promise<Response>
): Promise<TokenPair | null> {
  for (const [key, entry] of renewals) {
    if (entry.settledAt && Date.now() - entry.settledAt > SHARE_MS) renewals.delete(key);
  }

  const shared = renewals.get(refreshToken);
  if (shared) return shared.pair;

  const entry: { pair: Promise<TokenPair | null>; settledAt?: number } = {
    pair: readTokenPair(refreshToken, exchange).then((pair) => {
      if (pair) entry.settledAt = Date.now();
      else renewals.delete(refreshToken);
      return pair;
    }),
  };
  renewals.set(refreshToken, entry);
  return entry.pair;
}

async function readTokenPair(
  refreshToken: string,
  exchange: () => Promise<Response>
): Promise<TokenPair | null> {
  try {
    const res = await exchange();
    if (!res.ok) {
      console.error('Session renewal refused with status', res.status);
      return null;
    }
    const body = await res.json();
    const accessToken = body?.accessToken ?? body?.token;
    if (!accessToken) return null;
    return { accessToken, refreshToken: body?.refreshToken ?? refreshToken };
  } catch (err) {
    console.error('Session renewal failed:', err instanceof Error ? err.message : err);
    return null;
  }
}
