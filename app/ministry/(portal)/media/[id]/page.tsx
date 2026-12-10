import { SermonOverview } from '@/components/sermon-admin/sermon-overview';

/** Church Admin reuses the Sermon Overview modal (Figma 494:21304). */
export default async function MinistryViewSermonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SermonOverview backTo="/ministry/media" id={id} />;
}
