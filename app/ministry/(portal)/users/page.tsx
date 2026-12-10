'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { getTenantMembers, type TenantMember } from '@/lib/api/tenant';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function MinistryUsersPage() {
  const [users, setUsers] = useState<TenantMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    getTenantMembers()
      .then(setUsers)
      .catch(() => toast.error('Could not load users.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const userTypeLabel = (u: TenantMember) => {
    if (!u.userType) return 'Member';
    return u.userType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  };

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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[260px] max-w-[380px] flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#9AA4B2]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or scope"
            className="h-[40px] w-full rounded-[8px] border border-[#EDEDED] bg-white pl-9 pr-3 text-[13px] outline-none focus:border-brand-blue"
          />
        </div>
        <Link
          href="/ministry/users/invite"
          className="flex h-[40px] items-center gap-2 rounded-[8px] bg-brand-blue px-4 text-[13px] font-medium text-white no-underline hover:opacity-90"
        >
          <UserPlus className="size-4" /> Invite user
        </Link>
      </div>

      <div className="rounded-[14px] bg-white">
        {loading ? (
          <p className="py-12 text-center text-[13px] text-brand-gray-400">Loading users…</p>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-brand-gray-400">
            {search ? 'No users match your search.' : 'No users found.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[11px] font-semibold uppercase tracking-wide text-[#999]">
                  <th className="px-6 pb-3 pt-5">Display name</th>
                  <th className="pb-3 pr-4 pt-5">Email</th>
                  <th className="pb-3 pr-4 pt-5">User type</th>
                  <th className="pb-3 pr-4 pt-5">Created</th>
                  <th className="pb-3 pr-6 pt-5">Created by</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-t border-[#f2f2f2] hover:bg-[#fafafa]">
                    <td className="px-6 py-4 font-medium text-[#1a1a1a]">{u.name || '—'}</td>
                    <td className="py-4 pr-4 text-brand-gray-500">{u.email}</td>
                    <td className="py-4 pr-4">
                      <span className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                        u.userType?.includes('ADMIN')
                          ? 'bg-[#e8f0fe] text-[#1a73e8]'
                          : 'bg-[#f5f5f5] text-[#555]'
                      )}>
                        {userTypeLabel(u)}
                      </span>
                    </td>
                    <td className="py-4 pr-4 text-brand-gray-500 text-[12px]">{u.joinedAt || '—'}</td>
                    <td className="py-4 pr-6 text-brand-gray-500 text-[12px]">{u.createdBy || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
