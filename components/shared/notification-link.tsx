import { notificationLink } from '@/lib/notification-link';

/** "Open" for a notification that points somewhere. */
export function NotificationLink({ url }: { url?: string }) {
  const href = notificationLink(url);
  if (!href) return null;
  const external = href.startsWith('https://');
  return (
    <a
      href={href}
      className="text-[11px] font-medium text-brand-blue underline"
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      Open
    </a>
  );
}
