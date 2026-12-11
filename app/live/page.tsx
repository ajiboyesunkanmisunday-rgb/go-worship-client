import { PublicPageShell } from '@/components/church/public-page-shell';
import { LiveServices } from '@/components/church/church-library';

export const metadata = { title: 'Live services' };

export default function PublicLivePage() {
  return (
    <PublicPageShell heading={{ eyebrow: 'Wherever you are', title: 'Join us online', description: 'Join a live service, find the next broadcast or revisit a replay.' }} invite>
      <LiveServices audience="public" />
    </PublicPageShell>
  );
}
