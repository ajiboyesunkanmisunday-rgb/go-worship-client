/**
 * What the API says about the security check for one web address. A church can
 * switch the check off for its own address; the platform address always has it.
 */
export type CaptchaSetting = { required: boolean; siteKey?: string };

/** Anything unclear counts as required, so a failure never switches the check off. */
export function readCaptchaSetting(status: number, body: unknown): CaptchaSetting {
  const reply = (body ?? {}) as { captchaRequired?: unknown; siteKey?: unknown };
  if (status === 200 && reply.captchaRequired === false) return { required: false };
  const siteKey = status === 200 && typeof reply.siteKey === 'string' ? reply.siteKey.trim() : '';
  return siteKey ? { required: true, siteKey } : { required: true };
}

export const captchaSettingFailure = (): CaptchaSetting => ({ required: true });
