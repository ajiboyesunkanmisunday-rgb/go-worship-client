import { api } from './client';

export type Donation = {
  id: string;
  fundId?: string;
  campusId?: string;
  donorUserId?: string;
  userProfileId?: string;
  donorName?: string;
  donorEmail?: string;
  amount: number;
  currency: string;
  source?: string;
  status: string;
  receivedAt?: string;
  canceledAt?: string;
  reversedAt?: string;
  note?: string;
};

export type DonationPayment = {
  id: string;
  paymentReference?: string;
  gatewayType?: string;
  status: string;
  failureMessage?: string;
  requestedAt?: string;
};

/** GET /tenant/donations: every gift recorded for the church. */
export const getDonations = (page: number, size: number) =>
  api.get<{ content: Donation[]; totalPages: number; totalElements: number }>(
    `/tenant/donations?page=${page}&size=${size}`
  );

/** GET /tenant/donations/{id}/payments: each attempt to take the money for one gift. */
export const getDonationPayments = (donationId: string) =>
  api.get<DonationPayment[]>(`/tenant/donations/${encodeURIComponent(donationId)}/payments`);

/** POST /tenant/billing/payments/{id}/receipt/email: emails the receipt to the payer. */
export const emailPaymentReceipt = (paymentId: string) =>
  api.post<unknown>(`/tenant/billing/payments/${encodeURIComponent(paymentId)}/receipt/email`);
