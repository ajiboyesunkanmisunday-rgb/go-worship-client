'use client';

import { useParams } from 'next/navigation';
import { Popup } from '@/components/shared/popup';
import { RouteDialog } from '@/components/shared/route-dialog';
import { TenantDetail } from '@/components/system/tenant-detail';
import { announcePopupClosed } from '@/lib/popup-closed';

export default function TenantDetailPopup() {
  const { id } = useParams<{ id: string }>();
  return (
    <Popup>
      <RouteDialog title="Tenant details" size="large">
        <TenantDetail key={id} id={id} inDialog onChanged={announcePopupClosed} />
      </RouteDialog>
    </Popup>
  );
}
