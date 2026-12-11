import { PublicPageShell } from '@/components/church/public-page-shell';
import { PublicEvents } from '@/components/church/public-events';

export const metadata = { title: 'Events' };

export default function PublicEventsPage() {
  return (
    <PublicPageShell
      heading={{ eyebrow: "What's on", title: 'Upcoming events', description: 'Find a gathering, save the date and plan your visit.' }}
      invite
    >
      <PublicEvents />
    </PublicPageShell>
  );
}
