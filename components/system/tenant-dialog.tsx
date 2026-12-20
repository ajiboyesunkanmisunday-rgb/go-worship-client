'use client';

import { RecordDialog } from '@/components/shared/popup';
import { TenantDetail } from './tenant-detail';

/** One tenant's details, over the list of tenants. */
export function TenantDialog({
  id,
  onClose,
  onChanged,
}: {
  id: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  return (
    <RecordDialog title="Tenant details" size="large" onClose={onClose}>
      <TenantDetail key={id} id={id} inDialog onChanged={onChanged} />
    </RecordDialog>
  );
}
