'use client';

import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { LoadError } from '@/components/shared/load-error';
import { getTenantRoles } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { ListSearch } from '@/components/shared/list-search';
import { matchesSearch } from '@/lib/list-search';

export default function MinistryRolesPage() {
  const roles = useLoad(getTenantRoles);
  const [query, setQuery] = useState('');
  const shown = (roles.data ?? []).filter((role) => matchesSearch(query, role.name, role.code, role.roleType));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <ShieldCheck className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Roles</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            The roles that can be assigned to people in your church. Roles are set up by the platform
            and cannot be added or removed here.
          </p>
        </div>
      </div>

      <ListSearch value={query} onChange={setQuery} label="Search roles" />

      <div className="rounded-[14px] bg-white p-6">
        {roles.failed ? (
          <LoadError message="Roles could not be loaded." onRetry={roles.reload} />
        ) : !roles.data ? (
          <p role="status" className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : roles.data.length === 0 ? (
          <div className="py-10 text-center">
            <ShieldCheck className="mx-auto mb-3 size-10 text-brand-gray-300" />
            <p className="text-[14px] text-brand-gray-500">No roles yet.</p>
          </div>
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No roles match “{query.trim()}”.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[12px] font-medium text-brand-gray-500">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Code</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3">Description</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((role) => (
                  <tr key={role.id ?? role.code} className="border-b border-[#f9f9f9]">
                    <td className="py-3 pr-4 font-medium text-[#1a1a1a]">{role.name || '—'}</td>
                    <td className="py-3 pr-4 font-mono text-[12px] text-brand-gray-500">{role.code || '—'}</td>
                    <td className="py-3 pr-4 text-brand-gray-500">{role.roleType || '—'}</td>
                    <td className="py-3 text-brand-gray-500">{role.description || '—'}</td>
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
