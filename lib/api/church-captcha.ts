import { captchaSettingFailure, readCaptchaSetting, type CaptchaSetting } from '../captcha-setting';
import { readJson, upstreamFetch } from './server';

/**
 * Server-only. Asks the API whether the security check applies on a church's
 * own address, or on the platform's when `domain` is null.
 */
export async function captchaSettingFor(domain: string | null): Promise<CaptchaSetting> {
  try {
    const res = await upstreamFetch('/auth/captcha/site-key', {
      headers: domain ? { 'X-Tenant-Domain': domain } : {},
      signal: AbortSignal.timeout(8000),
    });
    return readCaptchaSetting(res.status, await readJson(res));
  } catch {
    return captchaSettingFailure();
  }
}
