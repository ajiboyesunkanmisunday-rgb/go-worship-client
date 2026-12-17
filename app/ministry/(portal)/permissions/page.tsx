'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { LoadError } from '@/components/shared/load-error';
import { getTenantPermissions } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

export default function MinistryPermissionsPage() {
  const permissions = useLoad(getTenantPermissions);
  const [search, setSearch] = useState('');

  const filtered = (permissions.data ?? []).filter((p) => {
    const q = search.toLowerCase();
    return !q
      || (p.name ?? '').toLowerCase().includes(q)
      || (p.code ?? '').toLowerCase().includes(q)
      || (p.type ?? '').toLowerCase().includes(q);
  });

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-1">
          ACCESS ADMINISTRATION
        </p>
        <h1 className="text-page-title">Permissions</h1>
        <p className="mt-1 text-page-subtitle">
          The permissions that roles in your church can include.
        </p>
      </div>

      <div className="relative min-w-[260px] max-w-[380px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#9AA4B2]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search permissions…"
          className="h-[40px] w-full rounded-[8px] border border-[#EDEDED] bg-white pl-9 pr-3 text-[13px] outline-none focus:border-brand-blue"
        />
      </div>

      <div className="surface">
        {permissions.failed ? (
          <LoadError message="Permissions could not be loaded." onRetry={permissions.reload} />
        ) : !permissions.data ? (
          <p role="status" className="py-12 text-center text-[13px] text-brand-gray-400">Loading permissions…</p>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-brand-gray-400">
            {search ? 'No permissions match your search.' : 'No permissions configured.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="grid-table min-w-[640px]">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Type</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => (
                  <tr key={p.id ?? i} >
                    <td className="font-medium text-[#1a1a1a]">{p.name ?? '—'}</td>
                    <td className="font-mono text-brand-gray-500">{p.code ?? '—'}</td>
                    <td>
                      {p.type ? (
                        <span className="rounded-full bg-[#f5f5f5] px-2.5 py-0.5 text-[11px] font-medium text-[#555]">
                          {p.type}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="max-w-[280px] text-brand-gray-500">
                      {p.description ?? '—'}
                    </td>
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
