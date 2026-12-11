import { api } from './client';

export type Settlement = {
  id: string;
  reference?: string;
  purpose?: string;
  amount: number;
  currency: string;
  paymentStatus?: string;
  requestedAt?: string;
  merchantReference?: string;
};

export type SettlementCheck = {
  settlementStatus?: string;
  batchId?: string;
  settledAt?: string;
};

/** GET /billing/settlements: the signed-in account's collected payments. */
export const getSettlements = (page: number, size: number) =>
  api.get<{ content: Settlement[]; totalPages: number; totalElements: number }>(
    `/billing/settlements?page=${page}&size=${size}`
  );

/** GET /billing/settlements/{id}/verification: asks the payment provider about one payment. */
export const verifySettlement = (id: string) =>
  api.get<SettlementCheck>(`/billing/settlements/${encodeURIComponent(id)}/verification`);
