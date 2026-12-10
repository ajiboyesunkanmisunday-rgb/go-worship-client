import { GivingsDetail } from '@/components/givings/givings-detail';
import { fetchRequestBranding } from '@/lib/api/bootstrap';
import { Suspense } from 'react';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function GivingsDetailPageIntercept({ params }: Props) {
  const { id } = await params;
  const branding = await fetchRequestBranding();

  return (
    <Suspense fallback={null}>
      <GivingsDetail isIntercepted id={id} branding={branding} />
    </Suspense>
  );
}
