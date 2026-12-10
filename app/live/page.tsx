import { PublicPageShell } from '@/components/church/public-page-shell';
import { LiveServices } from '@/components/church/church-library';

export const metadata = { title: 'Live services — Go Worship' };

export default function PublicLivePage() {
  return (
    <PublicPageShell>
      <LiveServices audience="public" />
    </PublicPageShell>
  );
}
