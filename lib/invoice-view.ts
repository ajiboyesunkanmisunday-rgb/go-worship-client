/** How platform invoices are dated and grouped by month and year. */

export type InvoiceDates = {
  issuedAt?: string;
  billingPeriodStart?: string;
  createdAt?: string;
};

export const UNDATED = 'Undated';

/** The date an invoice belongs to: when it was issued, else when its period starts. */
export function invoiceDate(invoice: InvoiceDates): string | undefined {
  return invoice.issuedAt ?? invoice.billingPeriodStart ?? invoice.createdAt;
}

/** "December 2026", or "Undated" when there is no usable date. */
export function monthYear(iso: string | undefined): string {
  const time = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(time)) return UNDATED;
  return new Date(time).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/** Each month and year that appears, newest first, with "Undated" last. */
export function monthYearOptions(dates: (string | undefined)[]): string[] {
  const latest = new Map<string, number>();
  for (const iso of dates) {
    const label = monthYear(iso);
    const time = iso ? Date.parse(iso) : NaN;
    const known = latest.get(label);
    latest.set(label, Number.isFinite(time) ? Math.max(time, known ?? -Infinity) : (known ?? -Infinity));
  }
  return [...latest.entries()]
    .sort(([aLabel, a], [bLabel, b]) => {
      if (aLabel === UNDATED) return 1;
      if (bLabel === UNDATED) return -1;
      return b - a;
    })
    .map(([label]) => label);
}
