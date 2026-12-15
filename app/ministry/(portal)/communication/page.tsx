'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { useState } from 'react';
import Link from 'next/link';
import { TableCard } from '@/components/shared/table-card';
import { ActionCard, StatCard } from '@/components/ministry/shared';
import { DELIVERY_LABELS, RecipientList, deliveryLabel } from '@/components/ministry/recipient-list';
import { formatDate } from '@/components/sermon-admin/content';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';
import { Plus, X } from 'lucide-react';
import { getTenantCampaigns, getTenantCommunicationsSent, type SentCommunication } from '@/lib/api/tenant';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import * as Dialog from '@radix-ui/react-dialog';

const CHART_COLORS = ['var(--brand-blue)', '#22a45d', '#ff8d28', 'var(--brand-lighter-blue)', '#eb0000'];

function readRate({ totalRecipients, readRecipients }: SentCommunication): number | null {
  if (!totalRecipients || readRecipients === undefined) return null;
  return Math.round((readRecipients / totalRecipients) * 100);
}

export default function MinistryCommunicationPage() {
  const sent = useLoad(getTenantCommunicationsSent);
  const campaigns = useLoad(getTenantCampaigns);
  const [viewing, setViewing] = useState<SentCommunication | null>(null);

  const batches = sent.data;
  const total = (count: (b: SentCommunication) => number) =>
    batches ? String(batches.reduce((sum, b) => sum + count(b), 0)) : '—';
  const scheduled = campaigns.data
    ? String(campaigns.data.filter((c) => c.status?.toUpperCase() === 'SCHEDULED').length)
    : '—';

  const statusData = Object.entries(DELIVERY_LABELS)
    .map(([status, name]) => ({ name, value: (batches ?? []).filter((b) => b.status === status).length }))
    .filter((d) => d.value > 0);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[26px] font-bold lg:text-[32px]">Communication</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard title="Total Messages" value={batches ? String(batches.length) : '—'} variant="white" />
        <StatCard title="Total Recipients" value={total((b) => b.totalRecipients ?? 0)} variant="green" />
        <StatCard
          title="Unread Messages"
          value={total((b) => Math.max((b.totalRecipients ?? 0) - (b.readRecipients ?? 0), 0))}
          variant="white"
        />
        <StatCard title="Scheduled Campaigns" value={scheduled} variant="white" />
        <ActionCard
          variant="blue"
          href="/ministry/communication/new"
          title="New Message"
          subtitle="Click here to Send messages"
          icon={
            <span className="flex size-9 items-center justify-center rounded-full bg-white/20">
              <Plus className="size-5 text-white" />
            </span>
          }
        />
      </div>

      <p className="text-[13px] text-brand-gray-500">
        Email, SMS and scheduled sends are managed under{' '}
        <Link href="/ministry/notification-campaigns" className="text-brand-blue">
          notification campaigns
        </Link>
        .
      </p>

      {campaigns.failed && <LoadError message="Campaigns could not be loaded." onRetry={campaigns.reload} />}

      {statusData.length > 0 && (
        <div className="rounded-[14px] bg-white p-6">
          <SectionHeading>Message Status Breakdown</SectionHeading>
          <p className="mt-0.5 text-[13px] text-brand-gray-500">Distribution by delivery status</p>
          <div className="mt-4 h-[150px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [String(v), 'Messages']} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={48} isAnimationActive={false}>
                  {statusData.map((d, i) => <Cell key={d.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {sent.failed ? (
        <LoadError message="Sent messages could not be loaded." onRetry={sent.reload} />
      ) : !batches ? (
        <p role="status" className="text-[13px] text-brand-gray-500">Loading messages…</p>
      ) : (
        <TableCard title="Recent Messages" filterOptions={Object.values(DELIVERY_LABELS)} filterAll="All status">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="text-left text-[13px] text-[#333]">
                {['Title', 'Recipients', 'Status', 'Date', 'Read Rate'].map((h) => (
                  <th key={h} className="py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {batches.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-[13px] text-brand-gray-400">No messages sent yet.</td></tr>
              ) : batches.map((m) => {
                const rate = readRate(m);
                return (
                  <tr key={m.batchId} className="border-t border-[#f2f2f2] text-[12px]">
                    <td className="py-4">{m.subject || '(no subject)'}</td>
                    <td className="py-4">
                      <p>{m.totalRecipients ?? '—'}</p>
                      <button
                        type="button"
                        onClick={() => setViewing(m)}
                        className="text-[11px] text-brand-blue underline hover:no-underline"
                      >
                        View recipients
                      </button>
                    </td>
                    <td className="py-4">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-1 text-[11px] font-medium',
                          m.status === 'DELIVERED'
                            ? 'bg-[#e7f7ee] text-[#34a853]'
                            : m.status === 'FAILED'
                              ? 'bg-[#fde8e8] text-[#eb0000]'
                              : 'bg-[#fff4e5] text-[#ff8d28]'
                        )}
                      >
                        {deliveryLabel(m.status)}
                      </span>
                    </td>
                    <td className="py-4">{formatDate(m.createdAt)}</td>
                    <td className="py-4">
                      {rate === null ? '—' : (
                        <span className="flex items-center gap-2">
                          <span className="h-1.5 w-[70px] rounded-full bg-[#eaeaea]">
                            <span className="block h-full rounded-full bg-[#34a853]" style={{ width: `${rate}%` }} />
                          </span>
                          {rate}%
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableCard>
      )}

      <Dialog.Root open={viewing !== null} onOpenChange={(v) => { if (!v) setViewing(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content aria-describedby={undefined} className="fixed top-1/2 left-1/2 z-50 w-[92%] max-w-[500px] max-h-[80vh] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[16px] bg-white data-[state=open]:animate-in data-[state=open]:zoom-in-95 flex flex-col">
            <div className="flex items-start justify-between p-6 pb-4">
              <div>
                <Dialog.Title className="text-[18px] font-bold">Recipients</Dialog.Title>
                <p className="text-[12px] text-brand-gray-500 mt-0.5">{viewing?.subject}</p>
              </div>
              <Dialog.Close aria-label="Close">
                <span className="flex size-8 items-center justify-center rounded-full border border-[#ddd]">
                  <X className="size-4" />
                </span>
              </Dialog.Close>
            </div>
            <div className="overflow-y-auto px-6 pb-6">
              {viewing && <RecipientList batchId={viewing.batchId} />}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
