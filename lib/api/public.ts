/**
 * Public pages API — reference data and public event listings.
 *
 * Backend:
 *   GET /public/pages/events/upcoming
 *   GET /public/pages/reference/countries
 *   GET /public/pages/reference/currencies
 *   GET /public/pages/reference/states
 *   GET /public/pages/reference/cities
 */

import { api } from './client';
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

export type LocationPage = {
  items?: { id?: number; name?: string; [key: string]: unknown }[];
  page?: number;
  size?: number;
  hasNext?: boolean;
};

/** GET /public/pages/events/upcoming */
export const getPublicUpcomingEvents = () =>
  api.get<unknown[]>('/public/pages/events/upcoming');

/** GET /public/pages/reference/countries */
export const getPublicCountries = () =>
  api.get<CountryOption[]>('/public/pages/reference/countries');

/** GET /public/pages/reference/currencies */
export const getPublicCurrencies = () =>
  api.get<CurrencyOption[]>('/public/pages/reference/currencies');

/** GET /public/pages/reference/states?countryCode={code} */
export const getPublicStates = (countryCode?: string) =>
  api.get<LocationPage>(
    `/public/pages/reference/states${countryCode ? `?countryCode=${encodeURIComponent(countryCode)}` : ''}`
  );

/** GET /public/pages/reference/cities?stateId={id} */
export const getPublicCities = (stateId?: number) =>
  api.get<LocationPage>(
    `/public/pages/reference/cities${stateId != null ? `?stateId=${stateId}` : ''}`
  );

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

