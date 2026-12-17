'use client';

import { useCallback } from 'react';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import { getTenantCommunicationRecipients, getTenantCommunicationTargets } from '@/lib/api/tenant';
import { EmptyState } from '@/components/shared/empty-state';

export const DELIVERY_LABELS: Record<string, string> = {
  QUEUED: 'Queued',
  PUBLISHED: 'Sent',
  DELIVERED: 'Delivered',
  PARTIALLY_DELIVERED: 'Partly delivered',
  FAILED: 'Failed',
};

export function deliveryLabel(status?: string): string {
  return status ? (DELIVERY_LABELS[status] ?? status) : '—';
}

/** Delivery and read status of each person a message was sent to. */
export function RecipientList({ batchId }: { batchId: string }) {
  const load = useCallback(async () => {
    const [recipients, targets] = await Promise.all([
      getTenantCommunicationRecipients(batchId),
      // Names are a convenience; the delivery status is still useful without them.
      getTenantCommunicationTargets().catch(() => []),
    ]);
    const names = new Map(targets.map((t) => [t.id, t.label]));
    return recipients.map((r) => ({ ...r, name: names.get(r.recipientUserId ?? '') }));
  }, [batchId]);
  const { data, failed, reload } = useLoad(load);

  if (failed) return <LoadError message="Recipients could not be loaded." onRetry={reload} />;
  if (!data) return <p role="status" className="py-3 text-[12px] text-brand-gray-500">Loading recipients…</p>;
  if (data.length === 0) return <EmptyState title="No recipients are recorded" compact />;

  return (
    <table className="grid-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Delivery</th>
          <th>Read</th>
        </tr>
      </thead>
      <tbody>
        {data.map((r, i) => (
          <tr key={r.receiptId ?? i} >
            <td>{r.name || 'Name not available'}</td>
            <td>{deliveryLabel(r.deliveryStatus)}</td>
            <td>{r.read === undefined ? '—' : r.read ? 'Yes' : 'No'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
