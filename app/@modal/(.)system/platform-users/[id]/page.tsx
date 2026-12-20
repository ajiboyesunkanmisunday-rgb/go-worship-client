'use client';

import { useParams } from 'next/navigation';
import { Popup } from '@/components/shared/popup';
import { RouteDialog } from '@/components/shared/route-dialog';
import { PlatformUserDetail } from '@/components/system/platform-user-detail';

export default function PlatformUserDetailPopup() {
  const { id } = useParams<{ id: string }>();
  return (
    <Popup>
      <RouteDialog title="Platform user details" size="medium">
        <PlatformUserDetail key={id} id={id} inDialog />
      </RouteDialog>
    </Popup>
  );
}
