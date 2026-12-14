'use client';

import Link from 'next/link';
import { RefreshCw, UserPlus } from 'lucide-react';
import { LoadError } from '@/components/shared/load-error';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { getTenantMembers, type TenantMember } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';

const userTypeLabel = (u: TenantMember) =>
  u.userType
    ? u.userType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Member';

function userRow(u: TenantMember): SmartRow {
  const name = u.name || '—';
  const type = userTypeLabel(u);
  const created = u.joinedAt || '—';
  const createdBy = u.createdBy || '—';
  return {
    text: [name, u.email, type, created, createdBy],
    cells: [
      <span key="name" className="font-medium text-[#1a1a1a]">{name}</span>,
      u.email,
      <span
        key="type"
        className={cn(
          'rounded-full px-2.5 py-0.5 text-[11px] font-medium',
          u.userType?.includes('ADMIN') ? 'bg-[#e8f0fe] text-[#1a73e8]' : 'bg-[#f5f5f5] text-[#555]'
        )}
      >
        {type}
      </span>,
      created,
      createdBy,
      <Link
        key="view"
        href={`/ministry/members/${u.id}`}
        aria-label={`View ${u.name || u.email}`}
        className="font-medium text-brand-blue no-underline hover:underline"
      >
        View
      </Link>,
    ],
  };
}

export default function MinistryUsersPage() {
  const users = useLoad(getTenantMembers);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-1">
          ACCESS ADMINISTRATION
        </p>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Tenant users</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Manage authorized access within each account scope.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={users.reload}
          className="flex h-[40px] items-center gap-2 rounded-[8px] border border-[#ddd] bg-white px-4 text-[13px] font-medium hover:bg-[#f5f5f5]"
        >
          <RefreshCw className="size-4" /> Refresh
        </button>
        <Link
          href="/ministry/users/invite"
          className="flex h-[40px] items-center gap-2 rounded-[8px] bg-brand-blue px-4 text-[13px] font-medium text-white no-underline hover:opacity-90"
        >
          <UserPlus className="size-4" /> Invite user
        </Link>
      </div>

      {users.failed ? (
        <LoadError message="Could not load users." onRetry={users.reload} />
      ) : !users.data ? (
        <p className="rounded-[14px] bg-white py-12 text-center text-[13px] text-brand-gray-500">Loading users…</p>
      ) : (
        <SmartTable
          headers={['Display name', 'Email', 'User type', 'Created', 'Created by', 'Details']}
          rows={users.data.map(userRow)}
          showExport={false}
          pageSizes={[10, 25, 50]}
          itemName="user"
          emptyNode={
            users.data.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-brand-gray-500">No users found</p>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
