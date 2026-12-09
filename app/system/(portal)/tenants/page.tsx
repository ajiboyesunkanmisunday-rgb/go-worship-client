'use client';

import { cn } from '@/lib/utils';
import { Plus, ClipboardList } from 'lucide-react';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { getSystemTenants, getSystemTenantManagementPage, suspendSystemTenant, type SystemTenant } from '@/lib/api/system';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';

const STATUS: Record<string, string> = {
  Active:    'bg-[#e7f7ee] text-[#34a853]',
  Pending:   'bg-[#fff4e5] text-[#ff8d28]',
  Suspended: 'bg-[#fde8e8] text-[#eb0000]',
};

const TABS = ['All Tenants', 'Active', 'Pending', 'Suspended'];

function TenantActions({ id, onSuspend }: { id: string; onSuspend: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);
  return (
    <>
    <span className="flex items-center gap-3 font-medium">
      <Link href={`/system/tenants/${id}`} className="text-brand-blue no-underline">
        View
      </Link>
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="text-[#eb0000]"
      >
        Suspend
      </button>
      <ConfirmModal
        open={confirm}
        onOpenChange={setConfirm}
        onConfirm={async () => {
          setConfirm(false);
          try {
            const result = await suspendSystemTenant(id);
            if (isStepUpChallenge(result)) { setChallenge(result); return; }
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Failed to suspend tenant');
            return;
          }
          onSuspend();
        }}
      />
    </span>
    {challenge && (
      <StepUpMfaDialog
        challenge={challenge}
        onSuccess={() => { setChallenge(null); onSuspend(); }}
        onClose={() => setChallenge(null)}
      />
    )}
    </>
  );
}

export default function SystemTenantsPage() {
  const [tab, setTab] = useState(0);
  const [tenants, setTenants] = useState<SystemTenant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Prefer paginated management endpoint (richer data); fall back to basic list.
    getSystemTenantManagementPage(0, 50)
      .then((page) => {
        type R = Record<string, unknown>;
        const items: R[] = Array.isArray(page) ? (page as R[]) : (Array.isArray((page as R)?.['content']) ? (page as R)['content'] as R[] : []);
        if (items.length > 0) {
          const rawStatus = (s: string) => (['Active', 'Suspended', 'Pending'] as const).find((v) => v.toLowerCase() === s.toLowerCase()) ?? 'Active';
          const mapped: SystemTenant[] = items.map((t) => {
            // Management response nests tenant data under a `tenant` key
            const ten = (t['tenant'] as R) ?? t;
            const sub = String(ten['subDomain'] ?? ten['subdomain'] ?? '');
            const domain = String(ten['customDomain'] ?? ten['domain'] ?? (sub ? `${sub}.go-worship.com` : ''));
            return {
              id: String(ten['id'] ?? t['id'] ?? ''),
              name: String(ten['name'] ?? ten['legalName'] ?? ten['organizationName'] ?? ''),
              domain,
              status: rawStatus(String(ten['status'] ?? t['status'] ?? 'Active')),
              plan: String(ten['planName'] ?? ten['subscriptionPlan'] ?? ''),
              members: Number(ten['memberCount'] ?? ten['members'] ?? 0),
              totalGiving: String(ten['totalGiving'] ?? ''),
              createdAt: String(ten['createdAt'] ?? ''),
            };
          });
          setTenants(mapped);
          return;
        }
        return getSystemTenants();
      })
      .then((data) => {
        if (data) setTenants(data as SystemTenant[]);
      })
      .catch(() => {
        getSystemTenants()
          .then((data) => { setTenants(data); })
          .catch(() => {});
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    tab === 0 ? tenants : tenants.filter((t) => t.status === TABS[tab]);

  const rows: SmartRow[] = filtered.map((t) => ({
    group: t.status,
    href: `/system/tenants/${t.id}`,
    text: [t.name, t.domain, t.status, t.plan, String(t.members), t.totalGiving ?? '', t.createdAt],
    cells: [
      <span key="n">
        <span className="block font-medium">{t.name}</span>
        <span className="block text-brand-gray-500">{t.domain}</span>
      </span>,
      <span
        key="s"
        className={cn('rounded-full px-2.5 py-1 text-[11px] font-medium', STATUS[t.status])}
      >
        {t.status}
      </span>,
      <span
        key="p"
        className="rounded-full bg-[#efeaff] px-2.5 py-1 text-[11px] font-medium text-[#6c4fd6]"
      >
        {t.plan || '—'}
      </span>,
      t.members || '—',
      t.totalGiving || '—',
      t.createdAt || '—',
      <TenantActions
        key="a"
        id={t.id}
        onSuspend={() =>
          setTenants((prev) =>
            prev.map((x) => x.id === t.id ? { ...x, status: 'Suspended' as const } : x)
          )
        }
      />,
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
        <Link
          href="/system/tenants/create"
          className="flex h-10 items-center gap-2 rounded-[8px] bg-[#22a45d] px-4 text-[14px] font-medium text-white no-underline transition-colors hover:bg-[#1c8c4f]"
        >
          <Plus className="size-4" />
          Add Tenant
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[13px]">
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
      ) : (
        <SmartTable
          headers={['Tenant', 'Status', 'Plan', 'Members', 'Revenue', 'Joined', 'Action']}
          rows={rows}
          filterOptions={['Active', 'Pending', 'Suspended']}
          filterAll="Filter"
          headerRowClassName="bg-brand-blue text-white"
          emptyNode={
            <div className="flex flex-col items-center justify-center py-12">
              <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-[#f2f2f2]">
                <ClipboardList className="size-7 text-[#bbb]" />
              </div>
              <p className="max-w-[340px] text-center text-[14px] text-[#888]">
                No tenants to display yet. The platform tenant directory will appear here once it is available.
              </p>
            </div>
          }
        />
      )}
    </div>
  );
}
