'use client';

import { useCallback } from 'react';
import {
  getSystemCommunicationRecipients,
  getSystemCommunicationTargets,
  statusLabel,
} from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { EmptyState } from '@/components/shared/empty-state';

type TenantOption = { id?: string; label?: string };

/** Who a broadcast went to, with the delivery state of each recipient. */
export function RecipientList({ batchId }: { batchId: string }) {
  const { data, failed, reload } = useLoad(
    useCallback(
      () => Promise.all([getSystemCommunicationRecipients(batchId), getSystemCommunicationTargets()]),
      [batchId]
    )
  );

  if (failed) return <LoadError message="Recipients could not be loaded." onRetry={reload} />;
  if (!data) return <p className="py-4 text-center text-[13px] text-brand-gray-500">Loading recipients…</p>;

  const [recipients, tenants] = data;
  if (recipients.length === 0) {
    return <EmptyState title="No recipients found" compact />;
  }
  const tenantNames = new Map((tenants as TenantOption[]).map((t) => [t.id, t.label]));

  return (
    <ul className="flex max-h-[45vh] flex-col gap-2 overflow-y-auto">
      {recipients.map((r, i) => (
        <li
          key={r.receiptId ?? i}
          className="flex items-center justify-between gap-3 rounded-[8px] bg-[#f8f8f8] px-3 py-2.5"
        >
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-medium">
              {tenantNames.get(r.recipientTenantId) ?? r.recipientTenantId ?? r.recipientUserId ?? '—'}
            </span>
            {r.recipientUserType && (
              <span className="block text-[11px] text-brand-gray-500">{statusLabel(r.recipientUserType)}</span>
            )}
          </span>
          <span className="shrink-0 text-[12px] text-brand-gray-500">
            {r.read ? 'Read' : r.deliveryStatus ? statusLabel(r.deliveryStatus) : '—'}
          </span>
        </li>
      ))}
    </ul>
  );
}
