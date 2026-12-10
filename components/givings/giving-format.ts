import type { PaymentResponse } from '@/lib/api/customer';
import { formatCurrency } from '@/lib/utils';

export function formatGift(amount?: number, currency?: string): string {
  if (amount == null) return '—';
  if (!currency) return String(amount);
  return formatCurrency(amount, { style: 'currency', currency });
}

export function giftDate(payment: PaymentResponse): Date | null {
  const value = payment.paidAt ?? payment.requestedAt;
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

export function giftStatus(status?: string): string {
  switch (status) {
    case 'SUCCEEDED': return 'Successful';
    case 'FAILED': return 'Failed';
    case 'CANCELED':
    case 'EXPIRED': return 'Cancelled';
    case 'REFUNDED': return 'Refunded';
    case 'PARTIALLY_REFUNDED': return 'Partly refunded';
    default: return 'Pending';
  }
}

const GATEWAYS: Record<string, string> = {
  LEADREMIT_PAY: 'LeadRemit Pay',
  STRIPE: 'Stripe',
  PAYPAL: 'PayPal',
};

export function paymentMethodName(gatewayType?: string): string {
  return gatewayType ? (GATEWAYS[gatewayType] ?? gatewayType) : '—';
}

export function giftType(source?: string): string {
  if (!source) return '—';
  return source === 'RECURRING_SCHEDULE' ? 'Recurring' : 'One-time';
}

/** One total per currency, largest first; amounts in different currencies are never added together. */
export function totalsByCurrency(gifts: PaymentResponse[]): { currency: string; total: number }[] {
  const totals = new Map<string, number>();
  for (const gift of gifts) {
    if (gift.amount == null || !gift.currency) continue;
    totals.set(gift.currency, (totals.get(gift.currency) ?? 0) + gift.amount);
  }
  return [...totals]
    .map(([currency, total]) => ({ currency, total }))
    .sort((a, b) => b.total - a.total);
}

/** Totals for each of the last twelve months, oldest first, in one currency. */
export function monthlyTotals(gifts: PaymentResponse[], currency: string, now = new Date()) {
  const months = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    return {
      key: `${start.getFullYear()}-${start.getMonth()}`,
      month: start.toLocaleDateString('en-US', { month: 'short' }),
      amount: 0,
    };
  });
  for (const gift of gifts) {
    const date = giftDate(gift);
    if (!date || gift.currency !== currency) continue;
    const month = months.find((m) => m.key === `${date.getFullYear()}-${date.getMonth()}`);
    if (month) month.amount += gift.amount ?? 0;
  }
  return months;
}
