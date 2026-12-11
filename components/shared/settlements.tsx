'use client';

import { useCallback, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { RefreshCw, X } from 'lucide-react';
import { LoadError } from '@/components/shared/load-error';
import { getSettlements, verifySettlement, type Settlement } from '@/lib/api/settlements';
import { useLoad } from '@/lib/api/use-load';
import { formatMoney } from '@/lib/utils';

const BUTTON =
  'rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-[#f5f5f5] disabled:opacity-50';

const words = (value?: string) => value?.replaceAll('_', ' ') ?? '—';

function Verification({ payment, onClose }: { payment: Settlement; onClose: () => void }) {
  const check = useLoad(useCallback(() => verifySettlement(payment.id), [payment.id]));

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[94%] max-w-[520px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[16px] bg-white p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <Dialog.Title className="text-[18px] font-bold">Settlement check</Dialog.Title>
            <Dialog.Close aria-label="Close" className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#ddd]">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {check.failed ? (
            <LoadError
              className="mt-4"
              message="The payment provider could not be asked about this payment."
              onRetry={check.reload}
            />
          ) : (
            <dl className="mt-4 grid gap-3 text-[13px]">
              {([
                ['Payment', payment.reference],
                ['Amount', formatMoney(payment.amount, payment.currency)],
                ['Merchant reference', payment.merchantReference],
                ['Settlement', check.data ? words(check.data.settlementStatus) : 'Checking…'],
                ['Batch', check.data ? check.data.batchId ?? 'Not available' : 'Checking…'],
                [
                  'Settled on',
                  check.data
                    ? check.data.settledAt
                      ? new Date(check.data.settledAt).toLocaleString()
                      : 'Not available'
                    : 'Checking…',
                ],
              ] as const).map(([label, value]) => (
                <div key={label} className="grid grid-cols-[140px_1fr] gap-3">
                  <dt className="text-brand-gray-500">{label}</dt>
                  <dd className="break-words">{value || '—'}</dd>
                </div>
              ))}
            </dl>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Payments collected for the signed-in account, with a check of each one's settlement. */
export function Settlements() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [selected, setSelected] = useState<Settlement>();
  const list = useLoad(useCallback(() => getSettlements(page, size), [page, size]));
  const rows = list.data?.content ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Settlements</h1>
          <p className="mt-1 max-w-2xl text-[14px] text-brand-gray-500">
            Payments collected for your account. An approved payment is settled later; settlement does not confirm that
            the money has reached your bank.
          </p>
        </div>
        <button type="button" onClick={list.reload} className={`flex items-center gap-1.5 ${BUTTON}`}>
          <RefreshCw aria-hidden="true" className="size-3.5" />
          Refresh
        </button>
      </div>

      <div className="rounded-[14px] bg-white p-6">
        {list.failed ? (
          <LoadError message="Settlements could not be loaded." onRetry={list.reload} />
        ) : list.loading ? (
          <p role="status" className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-brand-gray-500">
            No payments have been collected for this account.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#eee] text-[12px] text-brand-gray-500">
                  {['Payment', 'Purpose', 'Amount', 'Payment status'].map((heading) => (
                    <th key={heading} scope="col" className="py-2 pr-3 font-medium">{heading}</th>
                  ))}
                  <th scope="col" className="py-2 font-medium"><span className="sr-only">Settlement</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-[#f3f3f3]">
                    <td className="py-3 pr-3">
                      <span className="block">{row.reference}</span>
                      {row.requestedAt && (
                        <span className="block text-[12px] text-brand-gray-500">
                          {new Date(row.requestedAt).toLocaleDateString()}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3">{words(row.purpose)}</td>
                    <td className="py-3 pr-3">{formatMoney(row.amount, row.currency)}</td>
                    <td className="py-3 pr-3">{words(row.paymentStatus)}</td>
                    <td className="py-3">
                      <button type="button" onClick={() => setSelected(row)} className="font-medium text-brand-blue">
                        Check settlement
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {list.data && list.data.totalElements > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3 text-[13px]">
            <span>{list.data.totalElements} records</span>
            <label className="flex items-center gap-2">
              Rows per page
              <select
                value={size}
                onChange={(e) => { setPage(0); setSize(Number(e.target.value)); }}
                className="h-[34px] rounded-[8px] border border-[#ddd] bg-white px-2"
              >
                {[10, 20, 50].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <button type="button" className={BUTTON} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page + 1}</span>
            <button type="button" className={BUTTON} disabled={page + 1 >= list.data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>

      {selected && <Verification payment={selected} onClose={() => setSelected(undefined)} />}
    </div>
  );
}
