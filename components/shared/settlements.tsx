'use client';

import { useCallback, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { DetailList, DetailsDialog } from '@/components/shared/details-dialog';
import { LoadError } from '@/components/shared/load-error';
import { Pager } from '@/components/shared/pager';
import { getSettlements, verifySettlement, type Settlement } from '@/lib/api/settlements';
import { useLoad } from '@/lib/api/use-load';
import { formatMoney } from '@/lib/utils';

const BUTTON =
  'rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-[#f5f5f5] disabled:opacity-50';

const words = (value?: string) => value?.replaceAll('_', ' ') ?? '—';

function Verification({ payment, onClose }: { payment: Settlement; onClose: () => void }) {
  const check = useLoad(useCallback(() => verifySettlement(payment.id), [payment.id]));

  return (
    <DetailsDialog title="Settlement check" onClose={onClose}>
      {check.failed ? (
        <LoadError
          className="mt-4"
          message="The payment provider could not be asked about this payment."
          onRetry={check.reload}
        />
      ) : (
        <DetailList
          rows={[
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
          ]}
        />
      )}
    </DetailsDialog>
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
          <h1 className="text-page-title">Settlements</h1>
          <p className="mt-1 max-w-2xl text-page-subtitle">
            Payments collected for your account. An approved payment is settled later; settlement does not confirm that
            the money has reached your bank.
          </p>
        </div>
        <button type="button" onClick={list.reload} className={`flex items-center gap-1.5 ${BUTTON}`}>
          <RefreshCw aria-hidden="true" className="size-3.5" />
          Refresh
        </button>
      </div>

      <div className="surface p-6">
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
            <table className="grid-table min-w-[560px]">
              <thead>
                <tr>
                  {['Payment', 'Purpose', 'Amount', 'Payment status'].map((heading) => (
                    <th key={heading} scope="col" >{heading}</th>
                  ))}
                  <th scope="col" ><span className="sr-only">Settlement</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} >
                    <td>
                      <span className="block">{row.reference}</span>
                      {row.requestedAt && (
                        <span className="block text-[12px] text-brand-gray-500">
                          {new Date(row.requestedAt).toLocaleDateString()}
                        </span>
                      )}
                    </td>
                    <td>{words(row.purpose)}</td>
                    <td>{formatMoney(row.amount, row.currency)}</td>
                    <td>{words(row.paymentStatus)}</td>
                    <td>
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

      {selected && <Verification payment={selected} onClose={() => setSelected(undefined)} />}
    </div>
  );
}
