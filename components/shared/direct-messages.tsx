'use client';

import { useEffect, useState } from 'react';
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
import { NotificationLink } from '@/components/shared/notification-link';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';

const loadDirectMessages = () =>
  getInAppInbox('MESSAGE').then((items) => items.filter((i) => !i.conversationId));

/** Messages received outside any conversation. They cannot be replied to. */
export function DirectMessages() {
  const { refresh } = useCommunications();
  const { data: items, failed, reload } = useLoad(loadDirectMessages);
  const [unreadOnly, setUnreadOnly] = useState(false);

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

  const shown = unreadOnly ? items.filter((item) => !item.read) : items;

  return (
    <section className="rounded-[16px] border border-[#ebebeb] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold text-[#111]">Other messages</h2>
        <div role="group" aria-label="Show messages" className="flex gap-1 rounded-[8px] border border-[#e5e5e5] p-0.5">
          {[false, true].map((unread) => (
            <button
              key={String(unread)}
              type="button"
              aria-pressed={unreadOnly === unread}
              onClick={() => setUnreadOnly(unread)}
              className={cn(
                'rounded-[6px] px-3 py-1 text-[13px] font-medium transition-colors',
                unreadOnly === unread ? 'bg-brand-blue text-white' : 'text-brand-gray-500 hover:text-black'
              )}
            >
              {unread ? 'Unread' : 'All'}
            </button>
          ))}
        </div>
      </div>
      {!shown.length && (
        <p className="py-6 text-center text-[13px] text-brand-gray-400">You&apos;re all caught up.</p>
      )}
      <ul className="mt-2 divide-y divide-[#f5f5f5]">
        {shown.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className={cn('text-[14px] text-[#111]', item.read ? 'font-medium' : 'font-bold')}>
                {item.subject || item.senderDisplayName}
              </p>
              <p className="mt-0.5 break-words text-[13px] text-brand-gray-500">{item.body}</p>
              <p className="mt-1 text-[11px] text-brand-gray-400">
                {item.senderDisplayName} · {new Date(item.createdAt).toLocaleDateString()}
              </p>
              <NotificationLink url={item.actionUrl} />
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
