'use client';

import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { UserRowMenu } from '@/components/system/user-row-menu';
import { PlatformUserDialog } from '@/components/system/platform-user-dialog';
import { StackTabs } from '@/components/shared/stack-tabs';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSystemUsers } from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';

const ROLE_STYLE: Record<string, string> = {
  'Super Admin': 'bg-[#fde8e8] text-[#eb0000]',
  Admin:         'bg-[#fff4e5] text-[#ff8d28]',
  Support:       'bg-brand-blue/10 text-brand-blue',
  Auditor:       'bg-[#f2f2f2] text-[#555]',
};

const STATUS_STYLE = {
  Active:   'bg-[#e7f7ee] text-[#34a853]',
  Invited:  'bg-[#fff4e5] text-[#9a5200]',
  Inactive: 'bg-[#fde8e8] text-[#eb0000]',
};

const TABS = ['Super Admin', 'Admin', 'Support', 'Auditor'];
const ALL_USERS = 'All Users';
const VIEWS = [ALL_USERS, ...TABS];

/** The user in the address (?user=) opens over the list, so Back closes it. */
function OpenUser() {
  const router = useRouter();
  const id = useSearchParams().get('user');
  if (!id) return null;
  return <PlatformUserDialog id={id} onClose={() => router.replace('/system/platform-users', { scroll: false })} />;
}

/** System → Platform Users (board 778:38441). */
export default function SystemPlatformUsersPage() {
  const [view, setView] = useState(ALL_USERS);
  const { data: users = [], loading, failed, reload } = useLoad(getSystemUsers);

  const ranked = [...users].sort((a, b) => TABS.indexOf(a.role) - TABS.indexOf(b.role));
  const filtered = view === ALL_USERS ? ranked : ranked.filter((u) => u.role === view);

  const rows: SmartRow[] = filtered.map((u) => ({
    group: u.role,
    text: [u.name, u.email, u.role, u.status, u.lastLogin, u.createdAt],
    cells: [
      <span key="u">
        <span className="block font-medium">{u.name}</span>
        <span className="block text-brand-gray-500">{u.email}</span>
      </span>,
      <span
        key="r"
        className={cn(
          'rounded-full px-2.5 py-1 text-[11px] font-medium',
          ROLE_STYLE[u.role] ?? 'bg-[#f2f2f2] text-[#555]'
        )}
      >
        {u.role}
      </span>,
      <span
        key="s"
        className={cn('rounded-full px-2.5 py-1 text-[11px] font-medium', STATUS_STYLE[u.status])}
      >
        {u.status}
      </span>,
      u.lastLogin || '—',
      u.createdAt || '—',
      <UserRowMenu key="a" userId={u.id} />,
    ],
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Platform Users</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Manage admin users and permissions
          </p>
        </div>
        <Link
          href="/system/platform-users/create"
          className="flex h-10 items-center gap-2 rounded-[8px] bg-[#22a45d] px-4 text-[14px] font-medium text-white no-underline transition-colors hover:bg-[#1c8c4f]"
        >
          <Plus className="size-4" />
          Add User
        </Link>
      </div>

      <StackTabs tabs={VIEWS} value={view} onChange={setView} label="Platform user roles">
      {loading ? (
        <p className="py-10 text-center text-[14px] text-[#888]">Loading…</p>
      ) : failed ? (
        <LoadError message="Platform users could not be loaded." onRetry={reload} />
      ) : (
        <SmartTable
          headers={['Users', 'Role', 'Status', 'Last Login', 'Created', 'Action']}
          rows={rows}
          filterOptions={TABS}
          filterAll="Role: All"
        />
      )}
      </StackTabs>
      <Suspense>
        <OpenUser />
      </Suspense>
    </div>
  );
}
