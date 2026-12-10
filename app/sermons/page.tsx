import { PublicPageShell } from '@/components/church/public-page-shell';
import { SermonLibrary } from '@/components/church/church-library';

export const metadata = { title: 'Sermons — Go Worship' };

export default function PublicSermonsPage() {
  return (
    <PublicPageShell>
      <SermonLibrary audience="public" />
    </PublicPageShell>
  );
}
