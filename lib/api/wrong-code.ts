/**
 * The API answers a mistyped code ("Invalid OTP code", "Invalid TOTP code") with
 * 400, the same status it uses when it cannot apply a verified change.
 */
export function isWrongCode(status: number, body: unknown): boolean {
  const message = (body as { message?: unknown } | null)?.message;
  return status === 400 && typeof message === 'string' && /\binvalid\b.*\b(t?otp|code)\b/i.test(message);
}
