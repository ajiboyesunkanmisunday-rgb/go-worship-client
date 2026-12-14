import { useId } from 'react';

/** The link and Announcements fields of a message form, read with `messageExtras` from the notification link rules. */
export function MessageExtras({
  error,
  announcements = true,
  announcementNote,
}: {
  error?: string;
  /** Whether this kind of message can also appear on Announcements. */
  announcements?: boolean;
  announcementNote?: string;
}) {
  const hint = useId();
  return (
    <>
      <label className="flex flex-col gap-1.5 text-[13px] font-medium">
        Link (optional)
        <input
          name="link"
          maxLength={1000}
          placeholder="/dashboard/events"
          aria-invalid={Boolean(error)}
          aria-describedby={hint}
          className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] font-normal outline-none focus:border-brand-blue"
        />
        <span id={hint} className={error ? 'text-[12px] font-normal text-destructive' : 'text-[12px] font-normal text-brand-gray-500'}>
          {error ?? 'A page on this site that opens from the message, such as /dashboard/events.'}
        </span>
      </label>
      {announcements && (
        <label className="flex items-start gap-2 text-[13px]">
          <input type="checkbox" name="announcement" className="mt-0.5 size-4" />
          <span>
            Also show on the recipients&apos; Announcements page
            {announcementNote && <span className="block text-[12px] text-brand-gray-500">{announcementNote}</span>}
          </span>
        </label>
      )}
    </>
  );
}
