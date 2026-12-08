'use client';

import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { getTenantPermissions, type TenantPermission } from '@/lib/api/tenant';

export default function MinistryPermissionsPage() {
  const [permissions, setPermissions] = useState<TenantPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    getTenantPermissions()
      .then(setPermissions)
      .catch(() => setPermissions([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = permissions.filter((p) => {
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
        <h1 className="text-[26px] font-bold lg:text-[32px]">Permissions</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          View and manage permission definitions available within this tenant scope.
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

      <div className="rounded-[14px] bg-white">
        {loading ? (
          <p className="py-12 text-center text-[13px] text-brand-gray-400">Loading permissions…</p>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-brand-gray-400">
            {search ? 'No permissions match your search.' : 'No permissions configured.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[11px] font-semibold uppercase tracking-wide text-[#999]">
                  <th className="px-6 pb-3 pt-5">Name</th>
                  <th className="pb-3 pr-4 pt-5">Code</th>
                  <th className="pb-3 pr-4 pt-5">Type</th>
                  <th className="pb-3 pr-6 pt-5">Description</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => (
                  <tr key={p.id ?? i} className="border-t border-[#f2f2f2] hover:bg-[#fafafa]">
                    <td className="px-6 py-4 font-medium text-[#1a1a1a]">{p.name ?? '—'}</td>
                    <td className="py-4 pr-4 font-mono text-[11px] text-brand-gray-500">{p.code ?? '—'}</td>
                    <td className="py-4 pr-4">
                      {p.type ? (
                        <span className="rounded-full bg-[#f5f5f5] px-2.5 py-0.5 text-[11px] font-medium text-[#555]">
                          {p.type}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="max-w-[280px] py-4 pr-6 text-brand-gray-500 text-[12px]">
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
