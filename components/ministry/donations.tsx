'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { DetailList, DetailsDialog } from '@/components/shared/details-dialog';
import { LoadError } from '@/components/shared/load-error';
import { Pager } from '@/components/shared/pager';
import { emailPaymentReceipt, getDonationPayments, getDonations, type Donation } from '@/lib/api/donations';
import { getDonationFunds, getTenantCampuses } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { formatMoney } from '@/lib/utils';

const words = (value?: string) =>
  value ? value.charAt(0) + value.slice(1).toLowerCase().replaceAll('_', ' ') : '—';

const when = (value?: string) => (value ? new Date(value).toLocaleString() : undefined);

const contributor = (gift: Donation) => gift.donorName || gift.donorEmail || 'Name not given';

/** The names behind a gift's fund and campus IDs. */
const loadNames = async () => {
  const [funds, campuses] = await Promise.all([getDonationFunds(), getTenantCampuses()]);
  return new Map([...funds, ...campuses].map((item) => [item.id, item.name]));
};

function Payments({ donationId }: { donationId: string }) {
  const attempts = useLoad(useCallback(() => getDonationPayments(donationId), [donationId]));
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const sendReceipt = async (paymentId: string) => {
    try {
      await runWithStepUp(
        () => emailPaymentReceipt(paymentId),
        () => toast.success('Receipt sent to the payer')
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'The receipt could not be sent.');
    }
  };

  return (
    <section className="mt-6">
      <h3 className="text-[14px] font-semibold">Payment attempts</h3>
      {attempts.failed ? (
        <LoadError className="mt-2" message="Payment attempts could not be loaded." onRetry={attempts.reload} />
      ) : !attempts.data ? (
        <p role="status" className="mt-2 text-[13px] text-brand-gray-500">Loading…</p>
      ) : attempts.data.length === 0 ? (
        <p className="mt-2 text-[13px] text-brand-gray-500">No payment is linked to this gift.</p>
      ) : (
        <ul className="mt-2 divide-y divide-[#f0f0f0] text-[13px]">
          {attempts.data.map((attempt) => (
            <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="min-w-0 break-words">
                {attempt.paymentReference ?? attempt.id}
                <span className="block text-[12px] text-brand-gray-500">
                  {[words(attempt.status), attempt.gatewayType && words(attempt.gatewayType), when(attempt.requestedAt)]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                {attempt.failureMessage && (
                  <span className="block text-[12px] text-[#e53e3e]">{attempt.failureMessage}</span>
                )}
              </span>
              {attempt.status === 'SUCCEEDED' && (
                <button type="button" className="font-medium text-brand-blue" onClick={() => sendReceipt(attempt.id)}>
                  Email receipt
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {stepUpDialog}
    </section>
  );
}

export function Donations() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selected, setSelected] = useState<Donation>();
  const list = useLoad(useCallback(() => getDonations(page, size), [page, size]));
  const names = useLoad(loadNames);
  const rows = list.data?.content ?? [];
  const memberId = selected?.userProfileId ?? selected?.donorUserId;
  const nameOf = (id?: string) => (id ? names.data?.get(id) ?? id : undefined);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Donations</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">Every gift recorded for your church.</p>
        </div>
        <button
          type="button"
          onClick={list.reload}
          className="flex items-center gap-1.5 rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-[#f5f5f5]"
        >
          <RefreshCw aria-hidden="true" className="size-3.5" />
          Refresh
        </button>
      </div>

      <div className="rounded-[14px] bg-white p-6">
        {list.failed ? (
          <LoadError message="Donations could not be loaded." onRetry={list.reload} />
        ) : !list.data ? (
          <p role="status" className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-brand-gray-500">No gifts have been recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#eee] text-[12px] text-brand-gray-500">
                  {['Contributor', 'Amount', 'Source', 'Status', 'Received'].map((heading) => (
                    <th key={heading} scope="col" className="py-2 pr-3 font-medium">{heading}</th>
                  ))}
                  <th scope="col" className="py-2 font-medium"><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((gift) => (
                  <tr key={gift.id} className="border-b border-[#f3f3f3]">
                    <td className="py-3 pr-3">{contributor(gift)}</td>
                    <td className="py-3 pr-3">{formatMoney(gift.amount, gift.currency)}</td>
                    <td className="py-3 pr-3">{words(gift.source)}</td>
                    <td className="py-3 pr-3">{words(gift.status)}</td>
                    <td className="py-3 pr-3">{gift.receivedAt ? new Date(gift.receivedAt).toLocaleDateString() : '—'}</td>
                    <td className="py-3">
                      <button type="button" className="font-medium text-brand-blue" onClick={() => setSelected(gift)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {list.data && list.data.totalElements > 0 && (
          <Pager
            page={page}
            size={size}
            totalPages={list.data.totalPages}
            totalElements={list.data.totalElements}
            onPage={setPage}
            onSize={setSize}
          />
        )}
      </div>

      {selected && (
        <DetailsDialog title="Gift details" onClose={() => setSelected(undefined)}>
          <DetailList
            rows={[
              ['Contributor', contributor(selected)],
              ['Email', selected.donorEmail],
              ['Amount', formatMoney(selected.amount, selected.currency)],
              ['Fund', nameOf(selected.fundId)],
              ['Campus', nameOf(selected.campusId)],
              ['Status', words(selected.status)],
              ['Source', words(selected.source)],
              ['Received', when(selected.receivedAt)],
              ['Canceled', when(selected.canceledAt)],
              ['Reversed', when(selected.reversedAt)],
              ['Note', selected.note],
              ['Reference', selected.id],
            ]}
          />
          {memberId && (
            <Link
              href={`/ministry/members/${encodeURIComponent(memberId)}/contributions`}
              className="mt-4 inline-block text-[13px] font-medium text-brand-blue"
            >
              See this member’s giving history
            </Link>
          )}
          <Payments donationId={selected.id} />
        </DetailsDialog>
      )}
    </div>
  );
}
