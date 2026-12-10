import { QuickAccess } from '@/components/sermon-admin/shared';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';

export default function SermonAdminMediaPage() {
  return (
    <div className="flex flex-col gap-5">
      <UnavailableNotice title="The media library is not available yet">
        Uploaded files cannot be listed or managed here. Recordings, notes and cover images are attached to each
        sermon when you add or edit it.
      </UnavailableNotice>
      <QuickAccess />
    </div>
  );
}
