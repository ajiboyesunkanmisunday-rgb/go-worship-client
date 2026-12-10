import { EventDetail } from '@/components/events/event-detail';
import { fetchRequestBranding } from '@/lib/api/bootstrap';
import { Suspense } from 'react';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EventDetailsPageIntercept({ params }: Props) {
  const { id } = await params;
  const branding = await fetchRequestBranding();

  return (
    <Suspense fallback={null}>
      <EventDetail isIntercepted id={id} branding={branding} />
    </Suspense>
  );
}
