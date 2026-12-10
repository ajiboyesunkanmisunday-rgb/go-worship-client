'use client';

import { StatCard } from '@/components/ministry/shared';
import { QuickAccess } from '@/components/group-leader/dashboard';
import { MemberList } from '@/components/group-leader/shared';
import { getTenantMembers } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

export default function GroupLeaderMembersPage() {
  const members = useLoad(getTenantMembers);
  const total = members.data ? String(members.data.length) : '—';
  const active = members.data ? String(members.data.filter((m) => m.status === 'Active').length) : '—';

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.55fr_1.45fr]">
        <div className="grid grid-cols-2 gap-4">
          <StatCard title="Total Members" value={total} variant="blue" />
          <StatCard title="Active members" value={active} variant="white" />
        </div>
        <QuickAccess />
      </div>

      <MemberList members={members} />
    </div>
  );
}
