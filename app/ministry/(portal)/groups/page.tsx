import { GroupsUnavailable } from '@/components/group-leader/shared';

export default function MinistryGroupsPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[26px] font-bold lg:text-[32px]">Groups</h1>
      <GroupsUnavailable />
    </div>
  );
}
