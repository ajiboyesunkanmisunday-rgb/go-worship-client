import { PublicPageShell } from '@/components/church/public-page-shell';
import { LiveServices } from '@/components/church/church-library';

export const metadata = { title: 'Live services' };

export default function PublicLivePage() {
  return (
    <PublicPageShell page="live" invite>
      <LiveServices audience="public" />
    </PublicPageShell>
  );
}
