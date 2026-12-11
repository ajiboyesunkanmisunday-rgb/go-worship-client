/**
 * Public pages API — reference data, the contact form and published website pages.
 *
 * Backend:
 *   GET /public/pages/reference/countries
 *   GET /public/pages/reference/currencies
 */

import { api } from './client';
import type { SitePageView } from './site-pages';
import { executeRecaptchaWithKey } from '../recaptcha';

export type CountryOption = {
  id?: number;
  code?: string;
  iso3?: string;
  name?: string;
  phoneCode?: string;
  currencyCode?: string;
};

export type CurrencyOption = {
  code?: string;
  name?: string;
  symbol?: string;
};

/** GET /public/pages/reference/countries */
export const getPublicCountries = () =>
  api.get<CountryOption[]>('/public/pages/reference/countries');

/** GET /public/pages/reference/currencies */
export const getPublicCurrencies = () =>
  api.get<CurrencyOption[]>('/public/pages/reference/currencies');

/** GET /public/pages/contact/config */
export const getContactMessageConfig = () =>
  api.get<{ siteKey?: string }>('/public/pages/contact/config');

export type ContactMessageBody = {
  name: string;
  email: string;
  subject: string;
  message: string;
  consent: boolean;
};

const CONTACT_CAPTCHA_ACTION = 'contact_message';

/**
 * POST /public/pages/contact/messages. The backend validates the reCAPTCHA proof
 * from the X-Captcha-* headers, which must carry the same action the token was minted for.
 */
export async function sendContactMessage(siteKey: string, body: ContactMessageBody) {
  const token = await executeRecaptchaWithKey(siteKey, CONTACT_CAPTCHA_ACTION);
  if (!token) throw new Error('Contact verification is unavailable. Please use the published contact details.');
  return api.post<{ reference?: string }>('/public/pages/contact/messages', body, {
    headers: {
      'X-Captcha-Token': token,
      'X-Captcha-Action': CONTACT_CAPTCHA_ACTION,
      'X-Captcha-Ts': String(Date.now()),
      'X-Captcha-Nonce': crypto.randomUUID().replaceAll('-', ''),
    },
  });
}

/** GET /public/site-pages/{slug} */
export const getPublicSitePage = (slug: string) =>
  api.get<SitePageView>(`/public/site-pages/${encodeURIComponent(slug)}`);

/** GET /public/site-pages/{slug}/file, for a page published as a document. */
export const publicSitePageFileUrl = (slug: string) =>
  `/bff/gw/public/site-pages/${encodeURIComponent(slug)}/file`;
