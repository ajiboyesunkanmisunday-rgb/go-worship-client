'use client';

import { RecordDialog } from '@/components/shared/popup';
import { PlatformUserDetail } from './platform-user-detail';

/** One platform user's details, over the list of platform users. */
export function PlatformUserDialog({ id, onClose }: { id: string; onClose: () => void }) {
  return (
    <RecordDialog title="Platform user details" size="medium" onClose={onClose}>
      <PlatformUserDetail key={id} id={id} inDialog />
    </RecordDialog>
  );
}
