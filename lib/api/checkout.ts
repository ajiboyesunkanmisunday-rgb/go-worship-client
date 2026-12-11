/**
 * Giving checkout configuration, payment status and the hosted card lightbox.
 *
 * Backend:
 *   GET /public/checkout/config
 *   GET /public/checkout/links/{token}
 *   POST /public/checkout/donations
 *   GET /public/checkout/sessions/{checkoutToken}/status
 */

import { api } from './client';

/* -------- Pre-checkout config (CheckoutConfigurationResponse) -------- */

export type CheckoutConfig = {
  tenantId?: string;
  tenantDisplayName?: string;
  gatewayType?: 'LEADREMIT_PAY' | 'STRIPE' | 'PAYPAL';
  environment?: 'LOCAL' | 'STAGING' | 'SANDBOX' | 'PRODUCTION';
  supportedIntegrationTypes?: ('COLLECT_JS' | 'COLLECT_CHECKOUT' | 'PROVIDER_REDIRECT' | 'TOKENIZED')[];
  publicKey?: string;
  checkoutUrl?: string;
  branding?: Record<string, unknown>;
};

/** GET /public/checkout/config. Fails when the host does not belong to a church that accepts gifts. */
export const getCheckoutConfig = () => api.get<CheckoutConfig>('/public/checkout/config');

/* -------- Donation checkout -------- */

export type IntegrationType = 'COLLECT_JS' | 'COLLECT_CHECKOUT' | 'PROVIDER_REDIRECT' | 'TOKENIZED';
export type RedirectPreference =
  | 'APPLICATION_DEFAULT'
  | 'PAYMENT_STATUS'
  | 'DONATION_CONFIRMATION'
  | 'SUBSCRIPTION_BILLING'
  | 'NONE';

/** Returned by all donation creation + token exchange endpoints. */
export type CheckoutSessionResponse = {
  checkoutSessionId?: string;
  paymentId?: string;
  paymentReference?: string;
  paymentStatus?: 'PENDING' | 'PROCESSING' | 'REQUIRES_ACTION' | 'AUTHORIZED' | 'SUCCEEDED' | 'FAILED' | 'CANCELED' | 'EXPIRED' | 'PARTIALLY_REFUNDED' | 'REFUNDED';
  sessionStatus?: 'ACTIVE' | 'COMPLETED' | 'CANCELED' | 'EXPIRED' | 'REVOKED';
  gatewayType?: 'LEADREMIT_PAY' | 'STRIPE' | 'PAYPAL';
  integrationType?: IntegrationType;
  requiresRedirect?: boolean;
  redirectUrl?: string;
  issuedAt?: string;
  expiresAt?: string;
};

/* -------- Giving through a church's payment link -------- */

export type PaymentLink = {
  campusId?: string;
  fundId?: string;
  allowedCurrency?: string;
  status?: 'ACTIVE' | 'REVOKED' | 'EXPIRED';
};

/** GET /public/checkout/links/{token} */
export const getPaymentLink = (token: string) =>
  api.get<PaymentLink>(`/public/checkout/links/${encodeURIComponent(token)}`);

export type LinkGift = {
  checkoutLinkToken: string;
  campusId: string;
  fundId: string;
  currency: string;
  amount: number;
  donorName: string;
  donorEmail: string;
  integrationType: IntegrationType;
  redirectPreference: RedirectPreference;
};

/** POST /public/checkout/donations. The same idempotency key never charges twice. */
export const createLinkDonation = (gift: LinkGift & { idempotencyKey: string }) =>
  api.post<CheckoutSessionResponse>('/public/checkout/donations', gift);

/** POST /public/checkout/donations/{reference}/token */
export const submitDonationToken = (paymentReference: string, paymentToken: string) =>
  api.post<CheckoutSessionResponse>(
    `/public/checkout/donations/${encodeURIComponent(paymentReference)}/token`,
    { paymentToken }
  );

/* -------- Gateway helpers -------- */

export type PaymentStatusResponse = {
  paymentReference?: string;
  status: NonNullable<CheckoutSessionResponse['paymentStatus']>;
  receiptId?: string;
  receiptStatus?: 'PENDING' | 'GENERATED' | 'STORED' | 'SENT' | 'FAILED' | 'VOID';
  failureCode?: string;
  failureMessage?: string;
  updatedAt?: string;
};

/** GET /public/checkout/sessions/{checkoutToken}/status */
export const getCheckoutSessionStatus = (checkoutToken: string) =>
  api.get<PaymentStatusResponse>(
    `/public/checkout/sessions/${encodeURIComponent(checkoutToken)}/status`
  );

export function chooseIntegration(config: CheckoutConfig): IntegrationType {
  const supported = config.supportedIntegrationTypes ?? [];
  if (supported.includes('COLLECT_CHECKOUT')) return 'COLLECT_CHECKOUT';
  if (supported.includes('PROVIDER_REDIRECT')) return 'PROVIDER_REDIRECT';
  if (supported.includes('COLLECT_JS')) return 'COLLECT_JS';
  return 'COLLECT_CHECKOUT';
}

declare global {
  interface Window {
    CollectJS?: {
      configure(opts: {
        variant: 'lightbox' | 'inline';
        callback?: (token: { token: string }) => void;
        [key: string]: unknown;
      }): void;
      startPaymentRequest(): void;
    };
  }
}

const COLLECT_JS_CDN =
  'https://leadremit.transactiongateway.com/token/Collect.js';

function loadScript(publicKey: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.CollectJS && document.querySelector(`script[src="${COLLECT_JS_CDN}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = COLLECT_JS_CDN;
    s.async = true;
    s.setAttribute('data-tokenization-key', publicKey);
    s.setAttribute('data-variant', 'lightbox');
    s.onload = () => resolve();
    s.onerror = () => {
      s.remove();
      reject(new Error('Secure card entry could not load. Refresh the page and try again.'));
    };
    document.head.appendChild(s);
  });
}

/**
 * COLLECT_JS flow: open the Collect.js lightbox and resolve with the payment
 * token, which the caller exchanges to complete the checkout session.
 */
export async function startCollectJs(publicKey: string): Promise<string> {
  await loadScript(publicKey);
  return new Promise<string>((resolve, reject) => {
    const collect = window.CollectJS;
    if (!collect) return reject(new Error('Secure card entry could not start. Refresh the page and try again.'));
    collect.configure({
      variant: 'lightbox',
      callback: (token) => resolve(token.token),
    });
    collect.startPaymentRequest();
  });
}
