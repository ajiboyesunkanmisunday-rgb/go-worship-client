import { PublicPageShell } from '@/components/church/public-page-shell';
import { SermonLibrary } from '@/components/church/church-library';

export const metadata = { title: 'Sermons' };

export default function PublicSermonsPage() {
  return (
    <PublicPageShell heading={{ eyebrow: 'Watch and listen', title: 'Sermons', description: 'Messages to return to, share and carry into your week.' }} invite>
      <SermonLibrary audience="public" />
    </PublicPageShell>
  );
}
