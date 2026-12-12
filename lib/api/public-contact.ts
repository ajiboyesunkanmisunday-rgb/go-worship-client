import type { SiteContextType } from './site-context-type';

const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

/**
 * The contact details a website shows: the ones its account saved for the
 * public. A church's branding carries the platform's support address until the
 * church changes it, so only the platform's own site falls back to that.
 */
export function publicContactDetails(
  account: Record<string, unknown>,
  brand: Record<string, unknown>,
  contextType: SiteContextType
) {
  return {
    publicEmail:
      text(account.email) ?? (contextType === 'SYSTEM_OWNER' ? text(brand.supportEmail) : undefined),
    publicPhone: text(account.phone),
    publicAddress: text(account.address),
  };
}
