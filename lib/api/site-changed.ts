/** Cache tag of the brand and template that pages are built from. */
export const SITE_CONTEXT_TAG = 'site-context';
/** Response header the proxy sets when a request changed them. */
export const SITE_CHANGED_HEADER = 'x-site-changed';
/** Browser event that asks the open page to load them again. */
export const SITE_CHANGED_EVENT = 'gw:site-changed';

/** For requests made without the API client, which does this itself. */
export function announceSiteChange(response: Response): void {
  if (response.headers.has(SITE_CHANGED_HEADER) && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SITE_CHANGED_EVENT));
  }
}

/** Whether a successful request may have changed the brand or the active template. */
export function changesSite(method: string, path: string): boolean {
  if (method === 'GET' || method === 'HEAD') return false;
  // A protected save is applied when its verification code is accepted.
  return path === 'auth/mfa/verify' || /\/(branding|site-templates)(\/|$)/.test(`/${path}`);
}
