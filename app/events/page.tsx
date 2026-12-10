import { PublicPageShell } from '@/components/church/public-page-shell';
import { PublicEvents } from '@/components/church/public-events';

export const metadata = { title: 'Events — Go Worship' };

export default function PublicEventsPage() {
  return (
    <PublicPageShell>
      <PublicEvents />
    </PublicPageShell>
  );
}
