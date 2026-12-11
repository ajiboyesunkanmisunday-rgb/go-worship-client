'use client';

import { useEffect, useState } from 'react';
import { Bell, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import {
  getInAppInbox,
  markInAppReceiptRead,
  markInAppReceiptUnread,
  archiveInAppReceipt,
  type InAppCommunication,
} from '@/lib/api/auth';
import { useCommunications } from '@/components/shared/communications-provider';
import { cn } from '@/lib/utils';
import { AnnouncementsButton } from '@/components/shared/announcements-button';
import { NotificationLink } from '@/components/shared/notification-link';

type Tab = 'all' | 'unread';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function SystemNotificationsPage() {
  const { summary } = useCommunications();
  const [items, setItems] = useState<InAppCommunication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>('all');

  const load = () => {
    getInAppInbox('NOTIFICATION')
      .then((data) => {
        setItems(data);
        setError(false);
      })
      .catch(() => {
        setItems([]);
        setError(true);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [summary.unreadNotifications]);

  const displayed = tab === 'unread' ? items.filter((i) => !i.read) : items;

  const archive = (item: InAppCommunication) => {
    if (!item.receiptId) return;
    archiveInAppReceipt(item.receiptId)
      .then(load)
      .catch(() => toast.error('Could not archive the notification.'));
  };

  const toggleRead = (item: InAppCommunication) => {
    if (!item.receiptId) return;
    const update = item.read ? markInAppReceiptUnread : markInAppReceiptRead;
    update(item.receiptId)
      .then(load)
      .catch(() => toast.error('Could not update the notification.'));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Bell className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Notifications</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Updates and announcements sent to your account.
          </p>
        </div>
      </div>

      <div className="rounded-[14px] bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-[8px] border border-[#e5e5e5] p-0.5">
            {(['all', 'unread'] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn(
                  'rounded-[6px] px-3 py-1 text-[13px] font-medium capitalize transition-colors',
                  tab === t
                    ? 'bg-brand-blue text-white'
                    : 'text-brand-gray-500 hover:text-black',
                )}
              >
                {t === 'all' ? 'All' : 'Unread'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <AnnouncementsButton />
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                load();
              }}
              className="flex items-center gap-1.5 rounded-[8px] border border-[#e5e5e5] px-3 py-1.5 text-[13px] text-brand-gray-500 hover:text-black"
            >
              <RefreshCw className="size-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : error ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Could not load notifications. Try refreshing.</p>
        ) : displayed.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Nothing here yet.</p>
        ) : (
          <div className="flex flex-col divide-y divide-[#f5f5f5]">
            {displayed.map((item) => (
              <article
                key={item.id}
                className={cn(
                  'flex items-start justify-between gap-4 py-4',
                  !item.read && 'bg-[#f9fbff]',
                )}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {!item.read && (
                      <span className="size-2 shrink-0 rounded-full bg-brand-blue" />
                    )}
                    <p className="truncate text-[14px] font-semibold text-[#1a1a1a]">
                      {item.subject || item.senderDisplayName}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[13px] text-brand-gray-500 line-clamp-2">{item.body}</p>
                  <p className="mt-1 text-[11px] text-brand-gray-400">
                    {item.senderDisplayName} · {formatDate(item.createdAt)}
                  </p>
                  <NotificationLink url={item.actionUrl} />
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-medium',
                      item.read
                        ? 'bg-[#f0f0f0] text-brand-gray-500'
                        : 'bg-brand-blue/10 text-brand-blue',
                    )}
                  >
                    {item.read ? 'Read' : 'Unread'}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleRead(item)}
                      className="text-[11px] text-brand-blue hover:underline"
                    >
                      Mark {item.read ? 'unread' : 'read'}
                    </button>
                    {item.receiptId && (
                      <button
                        type="button"
                        onClick={() => archive(item)}
                        className="text-[11px] text-brand-gray-400 hover:text-[#333]"
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
