'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { getSystemCommunicationsSent, statusLabel } from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { ListSearch } from '@/components/shared/list-search';
import { matchesSearch } from '@/lib/list-search';
import { RecipientList } from '@/components/system/recipient-list';
import * as Dialog from '@radix-ui/react-dialog';
import { ListSkeleton } from '@/components/shared/list-skeleton';
import { EmptyState } from '@/components/shared/empty-state';

function statusClass(status: string) {
  if (status === 'DELIVERED') return 'bg-[#e7f7ee] text-[#34a853]';
  if (status === 'FAILED') return 'bg-[#fde8e8] text-[#eb0000]';
  return 'bg-brand-blue/10 text-brand-blue';
}

export default function SystemCommunicationsSentPage() {
  const { data: sent, failed, reload } = useLoad(getSystemCommunicationsSent);
  const [recipientsModal, setRecipientsModal] = useState<{ batchId: string; subject: string } | null>(null);
  const [query, setQuery] = useState('');
  const shown = (sent ?? []).filter((b) => matchesSearch(query, b.subject, b.type, b.status));

  const fmtDate = (s: string | undefined) => {
    if (!s) return '—';
    const d = new Date(s);
    return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-page-title">Sent broadcasts</h1>
        <p className="mt-1 text-page-subtitle">
          History of all system-wide broadcasts sent to tenants.
        </p>
      </div>

      <ListSearch value={query} onChange={setQuery} label="Search sent broadcasts" placeholder="Search by subject" />

      <div className="surface overflow-hidden">
        {failed ? (
          <LoadError className="py-8" message="Sent broadcasts could not be loaded." onRetry={reload} />
        ) : !sent ? (
          <ListSkeleton />
        ) : sent.length === 0 ? (
          <EmptyState title="No broadcasts sent yet" />
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No broadcasts match “{query.trim()}”.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="grid-table min-w-[700px]">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Type</th>
                  <th>Recipients</th>
                  <th>Delivered</th>
                  <th>Read</th>
                  <th>Failed</th>
                  <th>Status</th>
                  <th>Sent</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((b) => (
                  <tr
                    key={b.batchId}
                    className="cursor-pointer"
                    onClick={() => setRecipientsModal({ batchId: b.batchId, subject: b.subject ?? '' })}
                  >
                    <td>
                      <button type="button" className="block text-left font-medium text-[#1a1a1a]">
                        {b.subject || '—'}
                      </button>
                    </td>
                    <td>
                      <span className="rounded-full bg-brand-blue/10 px-2.5 py-0.5 text-[11px] font-medium text-brand-blue">
                        {b.type ? statusLabel(b.type) : '—'}
                      </span>
                    </td>
                    <td className="text-brand-gray-500">{b.totalRecipients ?? '—'}</td>
                    <td className="text-brand-gray-500">{b.deliveredRecipients ?? '—'}</td>
                    <td className="text-brand-gray-500">{b.readRecipients ?? '—'}</td>
                    <td className="text-[#eb0000]">{b.failedRecipients ?? '—'}</td>
                    <td>
                      {b.status ? (
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-medium ${statusClass(b.status)}`}>
                          {statusLabel(b.status)}
                        </span>
                      ) : (
                        <span className="text-brand-gray-500">—</span>
                      )}
                    </td>
                    <td className="text-brand-gray-500">{fmtDate(b.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog.Root open={!!recipientsModal} onOpenChange={(v) => { if (!v) setRecipientsModal(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[500px] max-h-[70vh] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[16px] bg-white flex flex-col">
            <div className="flex items-center justify-between p-6 pb-4 border-b border-[#eee]">
              <div>
                <Dialog.Title className="text-[18px] font-bold">Recipients</Dialog.Title>
                {recipientsModal && (
                  <p className="text-[12px] text-brand-gray-500 mt-0.5">{recipientsModal.subject}</p>
                )}
              </div>
              <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]">
                <X className="size-4" />
              </Dialog.Close>
            </div>
            <div className="overflow-y-auto px-6 pb-6 pt-4">
              {recipientsModal && <RecipientList batchId={recipientsModal.batchId} />}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
