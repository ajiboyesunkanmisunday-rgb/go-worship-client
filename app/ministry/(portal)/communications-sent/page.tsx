'use client';

import { useEffect, useState } from 'react';
import { SendHorizontal, ChevronDown, ChevronUp } from 'lucide-react';
import { getTenantCommunicationsSent, getTenantCommunicationRecipients } from '@/lib/api/tenant';
import { cn } from '@/lib/utils';

type SentBatch = {
  batchId?: string;
  id?: string;
  subject?: string;
  body?: string;
  channel?: string;
  type?: string;
  notificationType?: string;
  status?: string;
  recipientCount?: number;
  deliveredCount?: number;
  readCount?: number;
  failedCount?: number;
  sentAt?: string;
  createdAt?: string;
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function CommunicationsSentPage() {
  const [rows, setRows] = useState<SentBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [recipients, setRecipients] = useState<Record<string, unknown[]>>({});

  useEffect(() => {
    getTenantCommunicationsSent(0, 50)
      .then((page) => {
        type R = Record<string, unknown>;
        const items = Array.isArray(page)
          ? (page as R[])
          : Array.isArray((page as R)?.['content'])
            ? ((page as R)['content'] as R[])
            : [];
        setRows(items as SentBatch[]);
      })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  const toggle = (id: string) => {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!recipients[id]) {
      getTenantCommunicationRecipients(id)
        .then((data) => {
          type R = Record<string, unknown>;
          const list = Array.isArray(data) ? (data as R[]) : [];
          setRecipients((prev) => ({ ...prev, [id]: list }));
        })
        .catch(() => setRecipients((prev) => ({ ...prev, [id]: [] })));
    }
  };

  const getId = (row: SentBatch) => row.batchId ?? row.id ?? '';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <SendHorizontal className="size-5 text-brand-blue" />
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-0.5">
            COMMUNICATION CENTER · Sent
          </p>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Sent broadcasts</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            History of notifications and messages sent to your congregation.
          </p>
        </div>
      </div>

      <div className="rounded-[14px] bg-white p-6">
        {loading ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No sent broadcasts yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500">
                  <th className="py-3 pr-4">Subject</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3 pr-4">Recipients</th>
                  <th className="py-3 pr-4">Delivered</th>
                  <th className="py-3 pr-4">Read</th>
                  <th className="py-3 pr-4">Failed</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Sent</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const id = getId(row);
                  const isOpen = expanded === id;
                  return (
                    <>
                      <tr
                        key={id}
                        className="cursor-pointer border-b border-[#f9f9f9] transition-colors hover:bg-[#fafafa]"
                        onClick={() => toggle(id)}
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            {isOpen
                              ? <ChevronUp className="size-3.5 shrink-0 text-brand-gray-400" />
                              : <ChevronDown className="size-3.5 shrink-0 text-brand-gray-400" />
                            }
                            <span className="font-medium text-[#1a1a1a]">
                              {row.subject || '(no subject)'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-brand-gray-500">
                          {row.type ?? row.notificationType ?? row.channel ?? '—'}
                        </td>
                        <td className="py-3 pr-4 text-brand-gray-500">
                          {row.recipientCount ?? '—'}
                        </td>
                        <td className="py-3 pr-4 text-brand-gray-500">
                          {row.deliveredCount ?? '—'}
                        </td>
                        <td className="py-3 pr-4 text-brand-gray-500">
                          {row.readCount ?? '—'}
                        </td>
                        <td className="py-3 pr-4 text-brand-gray-500">
                          {row.failedCount ?? '—'}
                        </td>
                        <td className="py-3 pr-4">
                          <span className={cn(
                            'rounded-full px-2 py-0.5 text-[11px] font-medium',
                            row.status === 'SENT' || row.status === 'DELIVERED'
                              ? 'bg-[#e6f9ee] text-[#22a45d]'
                              : row.status === 'FAILED'
                                ? 'bg-[#fff0ee] text-[#e53e3e]'
                                : 'bg-[#f5f5f5] text-brand-gray-500',
                          )}>
                            {row.status || 'Unknown'}
                          </span>
                        </td>
                        <td className="py-3 text-brand-gray-500">
                          {row.sentAt ? formatDate(row.sentAt) : row.createdAt ? formatDate(row.createdAt) : '—'}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr key={`${id}-detail`}>
                          <td colSpan={8} className="border-b border-[#f0f0f0] bg-[#fafcff] px-6 py-3">
                            {row.body && (
                              <p className="mb-3 text-[13px] text-[#555]">{row.body}</p>
                            )}
                            {!recipients[id] ? (
                              <p className="text-[12px] text-brand-gray-400">Loading recipients…</p>
                            ) : recipients[id].length === 0 ? (
                              <p className="text-[12px] text-brand-gray-400">No recipient data.</p>
                            ) : (
                              <ul className="flex flex-wrap gap-2">
                                {(recipients[id] as Record<string, unknown>[]).slice(0, 10).map((r, i) => (
                                  <li key={i} className="rounded-[6px] bg-[#eef1ff] px-2 py-0.5 text-[11px] text-brand-blue">
                                    {String(r['name'] ?? r['email'] ?? r['userId'] ?? i)}
                                  </li>
                                ))}
                                {recipients[id].length > 10 && (
                                  <li className="text-[11px] text-brand-gray-400">
                                    +{recipients[id].length - 10} more
                                  </li>
                                )}
                              </ul>
                            )}
                          </td>
                        </tr>
                      )}
                    </>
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
