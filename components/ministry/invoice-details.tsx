'use client';

import { Loader2, Mail } from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { DetailList, DetailsDialog } from '@/components/shared/details-dialog';
import { LoadError } from '@/components/shared/load-error';
import { Button } from '@/components/ui/button';
import { emailTenantInvoice, getTenantInvoicePayments, type TenantInvoice } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { codeLabel, formatMoney } from '@/lib/utils';
import { EmptyState } from '@/components/shared/empty-state';

const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '');

/** One subscription invoice, its payment attempts, and a way to email its PDF. */
export function InvoiceDetails({ invoice, onClose }: { invoice: TenantInvoice; onClose: () => void }) {
  const loadPayments = useCallback(() => getTenantInvoicePayments(invoice.id), [invoice.id]);
  const payments = useLoad(loadPayments);
  const [sending, setSending] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const money = (amount?: number, currency = invoice.currency ?? '') =>
    amount != null ? formatMoney(amount, currency) : '';
  const period = [day(invoice.billingPeriodStart), day(invoice.billingPeriodEnd)].filter(Boolean).join(' to ');

  const email = async () => {
    setSending(true);
    try {
      await runWithStepUp(
        () => emailTenantInvoice(invoice.id),
        () => toast.success('Your request to email this invoice was accepted. It goes to your billing email address.')
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'The invoice could not be emailed.');
    } finally {
      setSending(false);
    }
  };

  return (
    <DetailsDialog title={`Invoice ${invoice.invoiceNumber || invoice.id}`} onClose={onClose}>
      <DetailList
        rows={[
          ['Status', invoice.status ? codeLabel(invoice.status) : ''],
          ['Subtotal', money(invoice.subtotal)],
          ['Tax', money(invoice.taxAmount)],
          ['Total', money(invoice.amount)],
          ['Billing period', period],
          ['Issued', day(invoice.issuedAt)],
          ['Due', day(invoice.dueAt)],
          ['Paid', day(invoice.paidAt)],
        ]}
      />

      <h3 className="text-card-title mt-5">Payment attempts</h3>
      {payments.failed ? (
        <LoadError message="Payment attempts could not be loaded." onRetry={payments.reload} className="mt-2" />
      ) : !payments.data ? (
        <p role="status" className="mt-2 text-[13px] text-brand-gray-500">Loading payment attempts…</p>
      ) : payments.data.length === 0 ? (
        <EmptyState title="No payment has been attempted for this invoice" compact />
      ) : (
        <ul className="mt-1 divide-y divide-[#f2f2f2] text-[12px]">
          {payments.data.map((payment) => (
            <li key={payment.id} className="flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="break-all font-mono">{payment.paymentReference || payment.id}</p>
                <p className="text-brand-gray-500">
                  {[day(payment.requestedAt), payment.gatewayType && codeLabel(payment.gatewayType)]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {payment.failureMessage && <p className="text-[#eb0000]">{payment.failureMessage}</p>}
              </div>
              <div className="shrink-0 text-right">
                <p className="font-medium">{money(payment.amount, payment.currency)}</p>
                <p className="text-brand-gray-500">{payment.status ? codeLabel(payment.status) : ''}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Button variant="outline" size="sm" className="mt-5 gap-1.5" disabled={sending} onClick={() => void email()}>
        {sending ? <Loader2 className="size-3.5 animate-spin" /> : <Mail aria-hidden="true" className="size-3.5" />}
        Email invoice PDF
      </Button>
      {stepUpDialog}
    </DetailsDialog>
  );
}
