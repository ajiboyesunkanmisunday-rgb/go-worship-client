import { EventForm } from '@/components/ministry-admin/event-form';

export default async function MinistryEditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventForm backPath="/ministry/events" eventId={id} />;
}
