'use client';

import { cn } from '@/lib/utils';
import { getInAppInbox, type InAppCommunication } from '@/lib/api/auth';
import { useCommunications } from '@/components/shared/communications-provider';
import { LoadError } from '@/components/shared/load-error';
import { NotificationLink } from '@/components/shared/notification-link';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

export function NotificationsBell({
  tone = 'light',
  viewAllHref = '/dashboard/notifications',
}: {
  tone?: 'light' | 'dark';
  /** Pass null in a portal that has no notifications page. */
  viewAllHref?: string | null;
}) {
  const { summary } = useCommunications();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<InAppCommunication[] | null>(null);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    getInAppInbox('NOTIFICATION')
      .then((data) => {
        setItems(data.filter((n) => !n.read).slice(0, 8));
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    load();
  }, [load, summary.unreadNotifications]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const unread = summary.unreadNotifications;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={`Alerts${unread > 0 ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'icon-stack relative -m-2.5 p-2.5 transition-colors',
          tone === 'dark'
            ? 'text-white/70 hover:text-white'
            : 'text-brand-gray-500 hover:text-black',
        )}
      >
        <Bell className="size-5" />
        <span className="icon-label">Alerts</span>
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            // The bell is not at the right edge, so on a phone the panel spans the screen instead of hanging from it.
            'fixed inset-x-4 z-50 mt-4 max-h-[calc(100dvh-6rem)] overflow-y-auto',
            'sm:absolute sm:left-auto sm:right-0 sm:top-full sm:max-h-none sm:w-[380px]',
            'rounded-[16px] border border-[#EDEDED] bg-white p-5 shadow-[0_12px_40px_rgba(0,0,0,0.12)]',
          )}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-card-title text-brand-blue">Notifications</h2>
            {viewAllHref && (
              <Link
                href={viewAllHref}
                onClick={() => setOpen(false)}
                className="text-[12px] text-brand-blue hover:underline"
              >
                View all
              </Link>
            )}
          </div>

          <ul className="mt-3 flex flex-col">
            {failed ? (
              <li>
                <LoadError message="Notifications could not be loaded." onRetry={load} />
              </li>
            ) : !items?.length ? (
              <li className="py-6 text-center text-[13px] text-brand-gray-400">
                {items ? 'No new notifications.' : 'Loading…'}
              </li>
            ) : null}
            {!failed && items?.map((n) => (
              <li
                key={n.id}
                className="flex items-start gap-3 rounded-[10px] bg-[#f6f6f6] px-3 py-3"
              >
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e7f7ee]">
                  <Bell className="size-[18px] text-[#34a853]" />
                </span>
                <div className="flex min-w-0 flex-col items-start gap-0.5">
                  <p className="text-[14px] font-bold text-[#1a1a1a]">
                    {n.subject || n.senderDisplayName}
                  </p>
                  <p className="text-[13px] leading-snug text-brand-gray-500">
                    {n.body}
                  </p>
                  <NotificationLink url={n.actionUrl} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
