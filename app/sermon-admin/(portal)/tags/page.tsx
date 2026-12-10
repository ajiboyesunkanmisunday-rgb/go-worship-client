import { QuickAccess } from '@/components/sermon-admin/shared';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';

export default function SermonAdminTagsPage() {
  return (
    <div className="flex flex-col gap-5">
      <UnavailableNotice title="Tags are not available yet">
        Sermons cannot be tagged at the moment. To group related messages, add them to a series.
      </UnavailableNotice>
      <QuickAccess />
    </div>
  );
}
