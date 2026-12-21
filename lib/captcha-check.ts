/**
 * Server-side reCAPTCHA v3 check for a public form that the API accepts without one.
 * A token can be checked only once, so never use this where the API checks it too.
 */

const VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
const DEFAULT_THRESHOLD = 0.5;

export type CaptchaVerdict = 'passed' | 'refused' | 'unavailable';

type Settings = {
  secret: string | undefined;
  threshold?: string;
  production: boolean;
  send?: typeof fetch;
};

export async function checkCaptcha(token: string, action: string, settings: Settings): Promise<CaptchaVerdict> {
  const { secret, production, send = fetch } = settings;
  if (!secret) {
    if (!production) return 'passed';
    console.error('RECAPTCHA_SECRET_KEY is not set');
    return 'unavailable';
  }

  let result: { success?: boolean; score?: number; action?: string; 'error-codes'?: string[] };
  try {
    const response = await send(VERIFY_URL, {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    result = await response.json();
  } catch (error) {
    console.error('Could not verify the CAPTCHA', error);
    return 'unavailable';
  }

  const threshold = Number(settings.threshold) || DEFAULT_THRESHOLD;
  const passed = result.success === true && result.action === action && (result.score ?? 0) >= threshold;
  if (!passed) {
    console.warn('CAPTCHA refused', { action, score: result.score, errors: result['error-codes'] });
  }
  return passed ? 'passed' : 'refused';
}
