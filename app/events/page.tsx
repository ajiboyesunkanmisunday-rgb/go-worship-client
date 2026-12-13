import { PublicPageShell } from '@/components/church/public-page-shell';
import { PublicEvents } from '@/components/church/public-events';

export const metadata = { title: 'Events' };

export default function PublicEventsPage() {
  return (
    <PublicPageShell
      page="events"
      invite
    >
      <PublicEvents />
    </PublicPageShell>
  );
}
