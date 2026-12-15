'use client';

import { cn } from '@/lib/utils';
import { Plus, ClipboardList } from 'lucide-react';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { StackTabs } from '@/components/shared/stack-tabs';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { getAllSystemTenants } from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { TenantDialog } from '@/components/system/tenant-dialog';
import { RefreshButton } from '@/components/shared/refresh-button';

const STATUS: Record<string, string> = {
  Active:    'bg-[#e7f7ee] text-[#34a853]',
  Pending:   'bg-[#fff4e5] text-[#ff8d28]',
  Trial:     'bg-brand-blue/10 text-brand-blue',
  Suspended: 'bg-[#fde8e8] text-[#eb0000]',
};

const ALL_TENANTS = 'All Tenants';
const STATUS_TABS = ['Active', 'Trial', 'Pending', 'Suspended'];

/** The tenant in the address (?tenant=) opens over the list, so Back closes it. */
function OpenTenant({ onChanged }: { onChanged: () => void }) {
  const router = useRouter();
  const id = useSearchParams().get('tenant');
  if (!id) return null;
  const close = () => router.replace('/system/tenants', { scroll: false });
  return <TenantDialog id={id} onClose={close} onChanged={onChanged} />;
}

export default function SystemTenantsPage() {
  const [selected, setSelected] = useState(ALL_TENANTS);
  const { data, loading, failed, reload } = useLoad(getAllSystemTenants);
  const tenants = data ?? [];

  // A tab for a status no tenant has would only ever be empty.
  const tabs = [ALL_TENANTS, ...STATUS_TABS.filter((status) => tenants.some((t) => t.status === status))];
  const tab = tabs.includes(selected) ? selected : ALL_TENANTS;
  const filtered = tab === ALL_TENANTS ? tenants : tenants.filter((t) => t.status === tab);

  const rows: SmartRow[] = filtered.map((t) => ({
    group: t.status,
    href: `/system/tenants?tenant=${t.id}`,
    sortValues: [t.name, t.slug ?? '', t.status, t.createdAtIso ?? ''],
    text: [t.name, t.domain, t.slug ?? '', t.email ?? '', t.status, t.plan, t.createdAt],
    cells: [
      <span key="n">
        <span className="block font-medium">{t.name}</span>
        <span className="block text-brand-gray-500">{t.domain}</span>
        {t.slug && !t.domain.startsWith(`${t.slug}.`) && (
          <span className="block text-brand-gray-500">{t.slug}</span>
        )}
      </span>,
      <span
        key="s"
        className={cn('rounded-full px-2.5 py-1 text-[11px] font-medium', STATUS[t.status] ?? 'bg-[#f2f2f2] text-brand-gray-500')}
      >
        {t.status}
      </span>,
      <span
        key="p"
        className="rounded-full bg-[#efeaff] px-2.5 py-1 text-[11px] font-medium text-[#6c4fd6]"
      >
        {t.plan || '—'}
      </span>,
      t.createdAt || '—',
      <Link
        key="a"
        href={`/system/tenants?tenant=${t.id}`}
        scroll={false}
        onClick={(e) => e.stopPropagation()}
        className="font-medium text-brand-blue no-underline"
      >
        View
      </Link>,
    ],
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">
            Tenants Management
          </h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Manage churches, plans, and account status
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton onClick={reload} busy={loading} className="h-10" />
          <Link
            href="/system/tenants/create"
            className="flex h-10 items-center gap-2 rounded-[8px] bg-[#22a45d] px-4 text-[14px] font-medium text-white no-underline transition-colors hover:bg-[#1c8c4f]"
          >
            <Plus className="size-4" />
            Add Tenant
          </Link>
        </div>
      </div>

      <StackTabs tabs={tabs} value={tab} onChange={setSelected} label="Tenant status">
      {loading && !data ? (
        <p className="py-10 text-center text-[14px] text-[#888]">Loading…</p>
      ) : failed ? (
        <LoadError message="Tenants could not be loaded." onRetry={reload} />
      ) : (
        <SmartTable
          headers={['Tenant', 'Status', 'Plan', 'Joined', 'Action']}
          csvHeaders={['Tenant', 'Domain', 'Workspace ID', 'Email', 'Status', 'Plan', 'Joined']}
          rows={rows}
          filterOptions={tabs.slice(1)}
          filterAll="Filter"
          sortOptions={['Name', 'Workspace ID', 'Status', 'Created']}
          pageSizes={[10, 25, 50]}
          itemName="tenant"
          headerRowClassName="bg-brand-blue text-white"
          emptyNode={
            <div className="flex flex-col items-center justify-center py-12">
              <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-[#f2f2f2]">
                <ClipboardList className="size-7 text-[#bbb]" />
              </div>
              <p className="max-w-[340px] text-center text-[14px] text-[#888]">
                No tenants to display yet.
              </p>
            </div>
          }
        />
      )}
      </StackTabs>

      <Suspense>
        <OpenTenant onChanged={reload} />
      </Suspense>
    </div>
  );
}
