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
        <h1 className="text-[26px] font-bold lg:text-[32px]">Sent broadcasts</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          History of all system-wide broadcasts sent to tenants.
        </p>
      </div>

      <ListSearch value={query} onChange={setQuery} label="Search sent broadcasts" placeholder="Search by subject" />

      <div className="rounded-[14px] bg-white overflow-hidden">
        {failed ? (
          <LoadError className="py-8" message="Sent broadcasts could not be loaded." onRetry={reload} />
        ) : !sent ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : sent.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No broadcasts sent yet.</p>
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No broadcasts match “{query.trim()}”.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[11px] font-semibold uppercase tracking-wide text-[#999]">
                  <th className="px-6 pb-3 pt-5">Subject</th>
                  <th className="pb-3 pr-4 pt-5">Type</th>
                  <th className="pb-3 pr-4 pt-5">Recipients</th>
                  <th className="pb-3 pr-4 pt-5">Delivered</th>
                  <th className="pb-3 pr-4 pt-5">Read</th>
                  <th className="pb-3 pr-4 pt-5">Failed</th>
                  <th className="pb-3 pr-4 pt-5">Status</th>
                  <th className="pb-3 pr-6 pt-5">Sent</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((b) => (
                  <tr
                    key={b.batchId}
                    className="border-t border-[#f2f2f2] hover:bg-[#fafafa] cursor-pointer"
                    onClick={() => setRecipientsModal({ batchId: b.batchId, subject: b.subject ?? '' })}
                  >
                    <td className="px-6 py-4">
                      <button type="button" className="block text-left font-medium text-[#1a1a1a]">
                        {b.subject || '—'}
                      </button>
                    </td>
                    <td className="py-4 pr-4">
                      <span className="rounded-full bg-brand-blue/10 px-2.5 py-0.5 text-[11px] font-medium text-brand-blue">
                        {b.type ? statusLabel(b.type) : '—'}
                      </span>
                    </td>
                    <td className="py-4 pr-4 text-brand-gray-500">{b.totalRecipients ?? '—'}</td>
                    <td className="py-4 pr-4 text-brand-gray-500">{b.deliveredRecipients ?? '—'}</td>
                    <td className="py-4 pr-4 text-brand-gray-500">{b.readRecipients ?? '—'}</td>
                    <td className="py-4 pr-4 text-[#eb0000]">{b.failedRecipients ?? '—'}</td>
                    <td className="py-4 pr-4">
                      {b.status ? (
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-medium ${statusClass(b.status)}`}>
                          {statusLabel(b.status)}
                        </span>
                      ) : (
                        <span className="text-brand-gray-500">—</span>
                      )}
                    </td>
                    <td className="py-4 pr-6 text-[12px] text-brand-gray-500">{fmtDate(b.createdAt)}</td>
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
