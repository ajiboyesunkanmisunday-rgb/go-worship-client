'use client';

import { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { DetailsDialog } from '@/components/shared/details-dialog';
import { LoadError } from '@/components/shared/load-error';
import { NotificationLink } from '@/components/shared/notification-link';
import { getInAppAnnouncements } from '@/lib/api/auth';
import { useLoad } from '@/lib/api/use-load';

function Announcements() {
  const list = useLoad(getInAppAnnouncements);

  if (list.failed) return <LoadError className="mt-4" message="Announcements could not be loaded." onRetry={list.reload} />;
  if (!list.data) return <p role="status" className="mt-4 text-[13px] text-brand-gray-500">Loading…</p>;
  if (list.data.length === 0) return <p className="mt-4 text-[13px] text-brand-gray-500">There are no announcements.</p>;

  return (
    <ul className="mt-4 divide-y divide-[#f0f0f0]">
      {list.data.map((item) => (
        <li key={item.id} className="py-3">
          <p className="text-[14px] font-semibold">{item.subject || item.senderDisplayName}</p>
          <p className="mt-1 whitespace-pre-line break-words text-[13px] text-brand-gray-500">{item.body}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-brand-gray-400">
            <span>
              {item.senderDisplayName} · {new Date(item.createdAt).toLocaleDateString()}
            </span>
            <NotificationLink url={item.actionUrl} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Opens the announcements published to the signed-in account. */
export function AnnouncementsButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-[8px] border border-[#e5e5e5] bg-white px-3 py-1.5 text-[13px] text-brand-gray-500 hover:text-black"
      >
        <Megaphone aria-hidden="true" className="size-3.5" />
        Announcements
      </button>
      {open && (
        <DetailsDialog title="Announcements" onClose={() => setOpen(false)}>
          <Announcements />
        </DetailsDialog>
      )}
    </>
  );
}
