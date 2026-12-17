import { GroupsUnavailable } from '@/components/group-leader/shared';

export default function MinistryGroupsPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-page-title">Groups</h1>
      <GroupsUnavailable />
    </div>
  );
}
