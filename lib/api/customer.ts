/**
 * Customer (member) payment history, payment methods, recurring giving and events.
 *
 * Backend:
 *   GET  /customer/payments                    → Page<PaymentResponse>
 *   GET  /customer/payments/{id}               → PaymentResponse
 *   GET  /member/contributions                 → Page<ContributionHistoryRow>
 *   GET  /customer/payment-methods             → PaymentMethodResponse[]
 *   GET  /customer/recurring-giving            → RecurringGivingSchedule[]
 *   POST /customer/payments/donations          → CheckoutSessionResponse
 */

import { api } from './client';
import type { CheckoutSessionResponse, IntegrationType, RedirectPreference } from './checkout';
import type { ChurchEvent, Page } from './church';

export type PaymentResponse = {
  id: string;
  paymentReference?: string;
  purpose?: 'DONATION' | 'TENANT_SUBSCRIPTION';
  source?: string;
  status?: string;
  amount?: number;
  currency?: string;
  payerName?: string;
  payerEmail?: string;
  /** The donation this payment settles. */
  businessReferenceId?: string;
  gatewayType?: string;
  requestedAt?: string;
  paidAt?: string;
};

type R = Record<string, unknown>;

const MAX_PAGES = 50;

async function getAllPages<T>(load: (page: number) => Promise<Page<T>>): Promise<T[]> {
  const items: T[] = [];
  let totalPages = 1;
  for (let page = 0; page < totalPages; page += 1) {
    // A partial list would produce wrong totals, so refuse rather than truncate.
    if (page === MAX_PAGES) throw new Error('There are too many records to show here.');
    const result = await load(page);
    items.push(...result.content);
    totalPages = result.totalPages;
  }
  return items;
}

/** GET /customer/payments — server-paged payment history. */
export const getCustomerPayments = (page = 0, size = 20) =>
  api.get<Page<PaymentResponse>>(`/customer/payments?page=${page}&size=${size}`);

/** GET /customer/payments/{id} */
export const getCustomerPaymentById = (id: string) =>
  api.get<PaymentResponse>(`/customer/payments/${encodeURIComponent(id)}`);

/** Every successful gift of the signed-in member. */
export async function getCompletedGifts(): Promise<PaymentResponse[]> {
  const payments = await getAllPages((page) => getCustomerPayments(page, 100));
  return payments.filter((p) => p.status === 'SUCCEEDED' && p.purpose !== 'TENANT_SUBSCRIPTION');
}

/** GET /member/contributions — fund name for each of the member's donations, keyed by donation id. */
export async function getDonationFundNames(): Promise<Map<string, string>> {
  const rows = await getAllPages((page) =>
    api.get<Page<{ id: string; fund?: string }>>(`/member/contributions?page=${page}&size=100`)
  );
  return new Map(rows.flatMap((row) => (row.fund ? [[row.id, row.fund] as const] : [])));
}

/** GET /customer/payment-methods */
export const getCustomerPaymentMethods = () =>
  api.get<R[]>('/customer/payment-methods').then((d) => Array.isArray(d) ? d : []);

export type RecurringGivingOptions = {
  funds?: { id: string; name: string }[];
  campuses?: { id: string; name: string }[];
  currencies?: { code: string; name: string }[];
};

/** GET /customer/recurring-giving/options */
export const getRecurringGivingOptions = () =>
  api.get<RecurringGivingOptions>('/customer/recurring-giving/options');

export const COLLECT_JS_CONFIGURATION_PATH = '/member/payment-methods/collect-js';

/** POST /member/payment-methods — saves the card behind a one-time token from the hosted card fields. */
export const saveMemberPaymentMethod = (paymentToken: string) =>
  api.post<unknown>('/member/payment-methods', { paymentToken, consent: true });

/** GET /customer/recurring-giving */
export const getCustomerRecurringGiving = () =>
  api.get<R[]>('/customer/recurring-giving').then((d) => Array.isArray(d) ? d : []);

/** POST /customer/recurring-giving */
export const createCustomerRecurringGiving = (payload: R) =>
  api.post<R>('/customer/recurring-giving', payload);

/** PATCH /customer/recurring-giving/{scheduleId}/pause */
export const pauseCustomerRecurringGiving = (scheduleId: string) =>
  api.patch<unknown>(`/customer/recurring-giving/${encodeURIComponent(scheduleId)}/pause`);

/** PATCH /customer/recurring-giving/{scheduleId}/resume */
export const resumeCustomerRecurringGiving = (scheduleId: string) =>
  api.patch<unknown>(`/customer/recurring-giving/${encodeURIComponent(scheduleId)}/resume`);

/** PATCH /customer/recurring-giving/{scheduleId}/cancel */
export const cancelCustomerRecurringGiving = (scheduleId: string) =>
  api.patch<unknown>(`/customer/recurring-giving/${encodeURIComponent(scheduleId)}/cancel`);

/** DELETE /customer/payment-methods/{paymentMethodId} */
export const revokeCustomerPaymentMethod = (paymentMethodId: string) =>
  api.del<unknown>(`/customer/payment-methods/${encodeURIComponent(paymentMethodId)}`);

/** PATCH /customer/payment-methods/{paymentMethodId}/default */
export const setDefaultCustomerPaymentMethod = (paymentMethodId: string) =>
  api.patch<unknown>(`/customer/payment-methods/${encodeURIComponent(paymentMethodId)}/default`);

/* -------- Customer donation checkout (authenticated giving flow) -------- */

export type CustomerDonationRequest = {
  campusId: string;
  fundId: string;
  amount: number;
  currency: string;
  idempotencyKey: string;
  integrationType: IntegrationType;
  redirectPreference: RedirectPreference;
  checkoutLinkToken?: string;
  paymentMethodId?: string;
  donorName?: string;
  donorEmail?: string;
  note?: string;
};

/** POST /customer/payments/donations — creates a donation payment, returns session with redirectUrl. */
export const createCustomerDonation = (payload: CustomerDonationRequest) =>
  api.post<CheckoutSessionResponse>('/customer/payments/donations', payload);

/**
 * POST /customer/payments/donations/{paymentReference}/token
 *
 * COLLECT_JS flow (authenticated): exchange a CollectJS paymentToken for a checkout session.
 */
export const exchangeCustomerCollectJsToken = (paymentReference: string, paymentToken: string) =>
  api.post<CheckoutSessionResponse>(
    `/customer/payments/donations/${encodeURIComponent(paymentReference)}/token`,
    { paymentToken }
  );

/* -------- Member events -------- */

export type MemberEventRegistration = {
  id: string;
  eventId: string;
  eventTitle: string;
  startAt?: string;
  location?: string;
  status: string;
};

const EVENTS_PAGE_SIZE = 50;

/** GET /in-app/communications/events/upcoming — published upcoming events of the member's church. */
export async function getMemberUpcomingEvents(): Promise<ChurchEvent[]> {
  const events: ChurchEvent[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const batch = await api.get<ChurchEvent[]>(
      `/in-app/communications/events/upcoming?page=${page}&size=${EVENTS_PAGE_SIZE}`
    );
    events.push(...batch);
    if (batch.length < EVENTS_PAGE_SIZE) break;
  }
  return events;
}

/** GET /member/church/events/registrations — the signed-in member's own registrations. */
export const getMyEventRegistrations = () =>
  getAllPages((page) =>
    api.get<Page<MemberEventRegistration>>(`/member/church/events/registrations?page=${page}`)
  );

/** POST /member/church/events/{eventId}/registrations */
export const registerForEvent = (eventId: string) =>
  api.post<unknown>(`/member/church/events/${encodeURIComponent(eventId)}/registrations`);
