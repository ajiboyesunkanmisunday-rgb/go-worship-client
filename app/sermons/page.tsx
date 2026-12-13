import { PublicPageShell } from '@/components/church/public-page-shell';
import { SermonLibrary } from '@/components/church/church-library';

export const metadata = { title: 'Sermons' };

export default function PublicSermonsPage() {
  return (
    <PublicPageShell page="sermons" invite>
      <SermonLibrary audience="public" />
    </PublicPageShell>
  );
}
