export type SecurityNotice = { id: string; title?: string; message?: string };

export type SecuritySummary = {
  riskLevel?: string;
  passwordExpiresAt?: string;
  notices: SecurityNotice[];
};

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : undefined);

/**
 * Reads `GET /self/security/summary`. The API description declares only an
 * object, so every field is checked before it is shown.
 */
export function securitySummary(raw: unknown): SecuritySummary {
  const summary = (raw ?? {}) as Record<string, unknown>;
  const notices = Array.isArray(summary.notices) ? (summary.notices as (Record<string, unknown> | null)[]) : [];
  const expires = text(summary.passwordExpiresAt);

  return {
    riskLevel: text(summary.riskLevel),
    passwordExpiresAt: expires && !Number.isNaN(Date.parse(expires)) ? expires : undefined,
    notices: notices.flatMap((notice, index) => {
      const title = text(notice?.title);
      const message = text(notice?.message);
      return title || message ? [{ id: text(notice?.id) ?? String(index), title, message }] : [];
    }),
  };
}
