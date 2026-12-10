'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import {
  archiveInAppReceipt,
  getInAppInbox,
  markInAppReceiptRead,
  markInAppReceiptUnread,
  type InAppCommunication,
} from '@/lib/api/auth';
import { useCommunications } from '@/components/shared/communications-provider';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';

const loadDirectMessages = () =>
  getInAppInbox('MESSAGE').then((items) => items.filter((i) => !i.conversationId));

/** Messages received outside any conversation. They cannot be replied to. */
export function DirectMessages() {
  const { refresh } = useCommunications();
  const { data: items, failed, reload } = useLoad(loadDirectMessages);

  useEffect(() => {
    window.addEventListener('gw:communication', reload);
    return () => window.removeEventListener('gw:communication', reload);
  }, [reload]);

  const update = async (change: (receiptId: string) => Promise<unknown>, item: InAppCommunication) => {
    if (!item.receiptId) return;
    try {
      await change(item.receiptId);
      reload();
      await refresh();
    } catch {
      toast.error('The message could not be updated.');
    }
  };

  if (failed) return <LoadError message="Some messages could not be loaded." onRetry={reload} />;
  if (!items?.length) return null;

  return (
    <section className="rounded-[16px] border border-[#ebebeb] bg-white p-5">
      <h2 className="text-[16px] font-bold text-[#111]">Other messages</h2>
      <ul className="mt-2 divide-y divide-[#f5f5f5]">
        {items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className={cn('text-[14px] text-[#111]', item.read ? 'font-medium' : 'font-bold')}>
                {item.subject || item.senderDisplayName}
              </p>
              <p className="mt-0.5 break-words text-[13px] text-brand-gray-500">{item.body}</p>
              <p className="mt-1 text-[11px] text-brand-gray-400">
                {item.senderDisplayName} · {new Date(item.createdAt).toLocaleDateString()}
              </p>
            </div>
            {item.receiptId && (
              <div className="flex shrink-0 flex-col items-end gap-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => void update(item.read ? markInAppReceiptUnread : markInAppReceiptRead, item)}
                  className="text-brand-blue hover:underline"
                >
                  Mark {item.read ? 'unread' : 'read'}
                </button>
                <button
                  type="button"
                  onClick={() => void update(archiveInAppReceipt, item)}
                  className="text-brand-gray-400 hover:text-[#333]"
                >
                  Archive
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
