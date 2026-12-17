'use client';

import { StatCard } from '@/components/ministry/shared';
import { QuickAccess } from '@/components/group-leader/dashboard';
import { GroupsUnavailable } from '@/components/group-leader/shared';
import { LoadError } from '@/components/shared/load-error';
import { getTenantMembers } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

export default function GroupLeaderGroupsPage() {
  const members = useLoad(getTenantMembers);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.55fr_1.45fr]">
        <div className="grid grid-cols-2 gap-4">
          <StatCard title="Total groups" value="—" variant="blue" subtitle="Not available yet" />
          <StatCard title="Total members" value={members.data ? String(members.data.length) : '—'} variant="white" />
        </div>
        <QuickAccess />
      </div>

      {members.failed && <LoadError message="Members could not be loaded." onRetry={members.reload} />}

      <GroupsUnavailable />
    </div>
  );
}
