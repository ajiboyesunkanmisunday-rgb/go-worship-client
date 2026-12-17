'use client';

import { Fragment, useState } from 'react';
import { SendHorizontal, ChevronDown, ChevronUp } from 'lucide-react';
import { getTenantCommunicationsSent } from '@/lib/api/tenant';
import { RecipientList, deliveryLabel } from '@/components/ministry/recipient-list';
import { formatDate } from '@/components/sermon-admin/content';
import { LoadError } from '@/components/shared/load-error';
import { ListSearch } from '@/components/shared/list-search';
import { matchesSearch } from '@/lib/list-search';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';
import { ListSkeleton } from '@/components/shared/list-skeleton';
import { EmptyState } from '@/components/shared/empty-state';

const TYPE_LABELS = { MESSAGE: 'Message', NOTIFICATION: 'Notification', CHAT: 'Chat' };

export default function CommunicationsSentPage() {
  const sent = useLoad(getTenantCommunicationsSent);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const shown = (sent.data ?? []).filter((row) => matchesSearch(query, row.subject, row.type, row.status));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <SendHorizontal className="size-5 text-brand-blue" />
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-0.5">
            COMMUNICATION CENTER · Sent
          </p>
          <h1 className="text-page-title">Sent broadcasts</h1>
          <p className="mt-1 text-page-subtitle">
            History of notifications and messages sent to your congregation.
          </p>
        </div>
      </div>

      <ListSearch value={query} onChange={setQuery} label="Search sent broadcasts" placeholder="Search by subject" />

      <div className="surface p-6">
        {sent.failed ? (
          <LoadError message="Sent broadcasts could not be loaded." onRetry={sent.reload} />
        ) : !sent.data ? (
          <ListSkeleton />
        ) : sent.data.length === 0 ? (
          <EmptyState title="No sent broadcasts yet" />
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No broadcasts match “{query.trim()}”.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="grid-table min-w-[800px]">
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
                {shown.map((row) => {
                  const isOpen = expanded === row.batchId;
                  const toggle = () => setExpanded(isOpen ? null : row.batchId);
                  return (
                    <Fragment key={row.batchId}>
                      <tr
                        className="cursor-pointer transition-colors"
                        onClick={toggle}
                      >
                        <td>
                          <button type="button" aria-expanded={isOpen} className="flex items-center gap-2 text-left">
                            {isOpen
                              ? <ChevronUp className="size-3.5 shrink-0 text-brand-gray-400" />
                              : <ChevronDown className="size-3.5 shrink-0 text-brand-gray-400" />
                            }
                            <span className="font-medium text-[#1a1a1a]">
                              {row.subject || '(no subject)'}
                            </span>
                          </button>
                        </td>
                        <td className="text-brand-gray-500">
                          {row.type ? TYPE_LABELS[row.type as keyof typeof TYPE_LABELS] ?? row.type : '—'}
                        </td>
                        <td className="text-brand-gray-500">{row.totalRecipients ?? '—'}</td>
                        <td className="text-brand-gray-500">{row.deliveredRecipients ?? '—'}</td>
                        <td className="text-brand-gray-500">{row.readRecipients ?? '—'}</td>
                        <td className="text-brand-gray-500">{row.failedRecipients ?? '—'}</td>
                        <td>
                          <span className={cn(
                            'rounded-full px-2 py-0.5 text-[11px] font-medium',
                            row.status === 'DELIVERED'
                              ? 'bg-[#e6f9ee] text-[#22a45d]'
                              : row.status === 'FAILED'
                                ? 'bg-[#fff0ee] text-[#e53e3e]'
                                : 'bg-[#f5f5f5] text-brand-gray-500',
                          )}>
                            {deliveryLabel(row.status)}
                          </span>
                        </td>
                        <td className="text-brand-gray-500">{formatDate(row.createdAt)}</td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={8} >
                            <RecipientList batchId={row.batchId} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
