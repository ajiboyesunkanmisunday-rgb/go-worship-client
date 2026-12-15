'use client';

import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { UserRowMenu } from '@/components/system/user-row-menu';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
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

/** System → Platform Users (board 778:38441). */
export default function SystemPlatformUsersPage() {
  const [tab, setTab] = useState(-1);
  const { data: users = [], loading, failed, reload } = useLoad(getSystemUsers);

  const ranked = [...users].sort((a, b) => TABS.indexOf(a.role) - TABS.indexOf(b.role));
  const filtered = tab === -1 ? ranked : ranked.filter((u) => u.role === TABS[tab]);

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
      <UserRowMenu key="a" userId={u.id} userEmail={u.email} />,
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

      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <button
          type="button"
          onClick={() => setTab(-1)}
          className={cn(
            'rounded-full px-4 py-1.5 transition-colors',
            tab === -1
              ? 'bg-brand-blue text-white'
              : 'bg-[#f2f2f2] text-brand-gray-500 hover:bg-[#e6e6e6]'
          )}
        >
          All Users
        </button>
        {TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(i)}
            className={cn(
              'rounded-full px-4 py-1.5 transition-colors',
              i === tab
                ? 'bg-brand-blue text-white'
                : 'bg-[#f2f2f2] text-brand-gray-500 hover:bg-[#e6e6e6]'
            )}
          >
            {t}
          </button>
        ))}
      </div>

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
    </div>
  );
}
