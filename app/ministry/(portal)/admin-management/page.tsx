'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import Link from 'next/link';
import { useState } from 'react';
import { TableCard } from '@/components/shared/table-card';
import { ActionCard, StatCard } from '@/components/ministry/shared';
import { formatDate } from '@/components/sermon-admin/content';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';
import { getTenantRoles, getTenantRoleByCode, getTenantPermissions, getTenantPermissionById, getTenantPermissionByCode, type TenantPermission } from '@/lib/api/tenant';
import { toast } from 'sonner';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';

export default function MinistryAdminManagementPage() {
  const roles = useLoad(getTenantRoles);
  const permissions = useLoad(getTenantPermissions);
  const [roleCodeSearch, setRoleCodeSearch] = useState('');
  const [permCodeSearch, setPermCodeSearch] = useState('');
  const [permDetail, setPermDetail] = useState<TenantPermission | null>(null);

  const handleRoleCodeSearch = async () => {
    if (!roleCodeSearch.trim()) return;
    try {
      await getTenantRoleByCode(roleCodeSearch.trim());
      toast.success(`Role found: ${roleCodeSearch}`);
    } catch { toast.error('Role not found.'); }
  };

  const handlePermSearch = async () => {
    if (!permCodeSearch.trim()) return;
    try {
      const p = await getTenantPermissionByCode(permCodeSearch.trim());
      setPermDetail(p);
    } catch { toast.error('Permission not found.'); }
  };

  const handlePermById = async (id: string) => {
    try {
      const p = await getTenantPermissionById(id);
      setPermDetail(p);
    } catch { toast.error('Could not load permission detail.'); }
  };

  const activeCount = (roles.data ?? []).filter((r) => r.active !== false).length;
  const inactiveCount = (roles.data ?? []).length - activeCount;
  const count = (value: number) => (roles.data ? String(value) : '—');

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-page-title">Admin management</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Total roles" value={count(roles.data?.length ?? 0)} variant="green" />
        <StatCard title="Active roles" value={count(activeCount)} variant="green" />
        <StatCard title="Inactive roles" value={count(inactiveCount)} variant="white" />
        <ActionCard
          variant="white"
          href="/ministry/users/invite"
          title="Add administrator"
          subtitle="Invite someone to help run the church"
          icon={
            <span className="flex size-9 items-center justify-center rounded-full bg-brand-blue/10">
              <Plus className="size-5 text-brand-blue" />
            </span>
          }
        />
      </div>

      {roles.data && roles.data.length > 0 && (
        <div className="surface p-6">
          <SectionHeading>Role Distribution</SectionHeading>
          <p className="mt-0.5 text-[13px] text-brand-gray-500">Active vs inactive breakdown</p>
          <div className="mt-4 h-[140px] w-full max-w-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[{ name: 'Active', value: activeCount }, { name: 'Inactive', value: inactiveCount }]}
                margin={{ top: 4, right: 8, bottom: 0, left: 0 }}
              >
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [String(v), 'Roles']} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={48} isAnimationActive={false}>
                  <Cell fill="#22a45d" />
                  <Cell fill="#e5e9f5" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {roles.failed ? (
        <LoadError message="Roles could not be loaded." onRetry={roles.reload} />
      ) : (
        <TableCard title="Roles">
          <table className="grid-table min-w-[760px]">
            <thead>
              <tr>
                {['Role ID', 'Role', 'Description', 'Status', 'Last Updated', 'Action'].map((h) => (
                  <th key={h} className="first:rounded-l-[8px] last:rounded-r-[8px]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!roles.data ? (
                <tr><td colSpan={6} className="text-center text-brand-gray-400">Loading roles…</td></tr>
              ) : roles.data.length === 0 ? (
                <tr><td colSpan={6} className="text-center text-brand-gray-400">No roles found.</td></tr>
              ) : roles.data.map((r) => (
                <tr key={r.id ?? r.code} >
                  <td>{r.code ?? r.id}</td>
                  <td>{r.name ?? '—'}</td>
                  <td className="max-w-[220px] text-brand-gray-500">{r.description ?? ''}</td>
                  <td className={cn('font-medium', r.active !== false ? 'text-[#34a853]' : 'text-[#eb0000]')}>
                    {r.active !== false ? 'Active' : 'Inactive'}
                  </td>
                  <td>{formatDate(r.updatedAt)}</td>
                  <td>
                    {r.id && (
                      <Link href={`/ministry/admin-management/${r.id}`} className="font-medium text-brand-blue no-underline">
                        View
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      {/* Role/Permission Search */}
      <div className="surface p-6">
        <SectionHeading className="mb-4">Role &amp; Permission Lookup</SectionHeading>
        <div className="flex flex-wrap gap-4">
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <input
              className="h-[36px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue min-w-0 flex-1 sm:w-[200px] sm:flex-none"
              placeholder="Lookup role by code…"
              value={roleCodeSearch}
              onChange={(e) => setRoleCodeSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void handleRoleCodeSearch(); }}
            />
            <button type="button" onClick={() => void handleRoleCodeSearch()} className="h-[36px] shrink-0 rounded-[8px] bg-brand-blue px-3 text-[12px] font-medium text-white hover:opacity-90">Search Role</button>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <input
              className="h-[36px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue min-w-0 flex-1 sm:w-[200px] sm:flex-none"
              placeholder="Lookup permission by code…"
              value={permCodeSearch}
              onChange={(e) => setPermCodeSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void handlePermSearch(); }}
            />
            <button type="button" onClick={() => void handlePermSearch()} className="h-[36px] shrink-0 rounded-[8px] bg-brand-blue px-3 text-[12px] font-medium text-white hover:opacity-90">Search Perm</button>
          </div>
        </div>
        {permDetail && (
          <div className="mt-4 rounded-[10px] border border-[#ddd] bg-[#f9fafb] p-4 text-[13px]">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-semibold">{permDetail.name ?? permDetail.code ?? '—'}</p>
                {permDetail.type && <p className="text-brand-gray-500 text-[11px] mt-0.5">{permDetail.type}</p>}
                {permDetail.description && <p className="mt-1 text-brand-gray-500">{permDetail.description}</p>}
              </div>
              <button type="button" onClick={() => setPermDetail(null)} className="text-brand-gray-400 hover:text-[#333]">
                <Plus className="size-4 rotate-45" />
              </button>
            </div>
          </div>
        )}
      </div>

      {permissions.failed && <LoadError message="Permissions could not be loaded." onRetry={permissions.reload} />}

      {permissions.data && permissions.data.length > 0 && (
        <div className="surface p-6">
          <SectionHeading className="mb-4">Permissions</SectionHeading>
          <div className="overflow-x-auto">
            <table className="grid-table min-w-[600px]">
              <thead>
                <tr>
                  {['Name', 'Code', 'Type', 'Description', 'Action'].map((h) => (
                    <th key={h} >{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {permissions.data.map((p, i) => (
                  <tr key={p.id ?? i} >
                    <td className="font-medium">{p.name ?? '—'}</td>
                    <td className="font-mono text-brand-gray-500">{p.code ?? '—'}</td>
                    <td>{p.type ?? '—'}</td>
                    <td className="max-w-[220px] text-brand-gray-500">{p.description ?? '—'}</td>
                    <td>
                      {p.id && (
                        <button type="button" onClick={() => void handlePermById(p.id!)} className="text-[12px] font-medium text-brand-blue hover:underline">Detail</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
