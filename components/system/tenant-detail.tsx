'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  getSystemTenant,
  getSystemTenantPaymentGateways,
  assignSystemTenantPaymentGateways,
  setSystemTenantGatewayActive,
  setSystemTenantPrimaryGateway,
  getSystemPaymentGateways,
  updateSystemTenantMerchantAccount,
  suspendSystemTenant,
  softDeleteSystemTenant,
  getSystemTenantManagement,
  reissueSystemTenantInvitation,
  activateSystemTenant,
  getSystemTenantSubscription,
  getSystemTenantSubscriptionLifecycle,
  getSystemTenantDomainReactivation,
  approveSystemTenantDomainReactivation,
  getSystemTenantMerchantAccount,
  type SystemTenant,
  type TenantPaymentGatewayAssignment,
  type SystemPaymentGateway,
  type SystemTenantManagementResponse,
} from '@/lib/api/system';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowLeft,
  ArrowUpRight,
  Ban,
  CalendarDays,
  Globe,
  Mail,
  MoreHorizontal,
  Phone,
  Slash,
  SquarePen,
  Tag,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';

/**
 * System → Tenant detail page (778:38441, "Edit Tenants" row). Header with
 * Active badge + Edit / ••• (Suspend / Delete Tenant), four stat cards, seven
 * tabs, and the Overview tab (Contact Information + Account Details). Replaces
 * the old single-page edit form at /system/tenants/[id].
 *
 * NOTE: the six non-Overview tabs (Members / Giving / Groups / Events /
 * Billing / Media) have designs that haven't been captured yet, so they render
 * an honest empty state rather than invented content. Flagged in
 * docs/design-audit.md.
 */

const TABS = [
  'Overview',
  'Management',
  'Members',
  'Giving',
  'Groups',
  'Events',
  'Billing',
  'Subscription',
  'Domain',
  'Media',
] as const;
type Tab = (typeof TABS)[number];

function GatewayAssignPanel({ tenantId, onAssigned }: { tenantId: string; onAssigned: () => void }) {
  const [available, setAvailable] = useState<SystemPaymentGateway[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [assigning, setAssigning] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    getSystemPaymentGateways().then(setAvailable).catch(() => {});
  }, [open]);

  const handleAssign = async () => {
    if (selected.length === 0) return;
    setAssigning(true);
    try {
      await assignSystemTenantPaymentGateways(tenantId, { gatewayCodes: selected });
      toast.success('Gateways assigned.');
      setOpen(false);
      setSelected([]);
      onAssigned();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Assignment failed.');
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="mt-4 border-t border-[#f2f2f2] pt-4">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="text-[13px] font-medium text-brand-blue hover:opacity-70">
          + Assign Gateway
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[13px] font-semibold">Assign Payment Gateways</p>
          <div className="flex flex-wrap gap-2">
            {available.map((gw) => {
              const gwId = String(gw.id ?? '');
              const on = selected.includes(gwId);
              return (
                <button
                  key={gwId}
                  type="button"
                  onClick={() => setSelected((p) => on ? p.filter((x) => x !== gwId) : [...p, gwId])}
                  className={cn('rounded-[6px] border px-3 py-1.5 text-[12px] transition-colors', on ? 'border-brand-blue bg-[#e9f0ff] text-brand-blue' : 'border-[#ddd] text-[#333] hover:bg-[#f5f5f5]')}
                >
                  {gw.displayName ?? gw.gatewayType ?? gwId}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => { setOpen(false); setSelected([]); }} className="text-[13px] text-brand-gray-500 hover:opacity-70">Cancel</button>
            <button type="button" disabled={assigning || selected.length === 0} onClick={() => void handleAssign()} className="flex h-[36px] items-center gap-1 rounded-[7px] bg-brand-blue px-4 text-[13px] font-medium text-white disabled:opacity-50">
              {assigning ? 'Assigning…' : 'Assign'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function buildStats(t: SystemTenant) {
  return [
    { label: 'Admin Users', value: t.adminUsers != null ? String(t.adminUsers) : '—', bg: 'bg-[#f6f8fb]' },
    { label: 'Church Members', value: t.members ? String(t.members) : '—', bg: 'bg-[#eafaf0]' },
    { label: 'Total Giving', value: t.totalGiving || '—', bg: 'bg-[#e9f7f5]' },
    { label: 'Current Plan', value: t.plan || '—', bg: 'bg-[#eef2fb]' },
  ];
}

type PaymentGateway = TenantPaymentGatewayAssignment & {
  id: string;
  gatewayType: string;
  displayName: string;
  active: boolean;
  primaryGateway: boolean;
  allowCustomerCheckout: boolean;
  allowSubscriptionBilling: boolean;
};

export function TenantDetail({ id }: { id: string }) {
  const router = useRouter();
  const back = '/system/tenants';
  const [tab, setTab] = useState<Tab>('Overview');
  const [menu, setMenu] = useState(false);
  const [del, setDel] = useState(false);
  const [tenant, setTenant] = useState<SystemTenant>(
    { id: '', name: '', domain: '', status: 'Active', plan: '', members: 0, createdAt: '' }
  );
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [suspending, setSuspending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);
  const stats = buildStats(tenant);

  useEffect(() => {
    getSystemTenant(id).then((t: SystemTenant | null) => { if (t) setTenant(t); }).catch(() => {});
    getSystemTenantPaymentGateways(id)
      .then((data) => {
        const mapped: PaymentGateway[] = data.map((g) => ({
          ...g,
          id:                     String(g.id ?? ''),
          gatewayType:            String(g.gatewayType ?? ''),
          displayName:            String(g.displayName ?? g.gatewayType ?? ''),
          active:                 Boolean(g.active),
          primaryGateway:         Boolean(g.primaryGateway),
          allowCustomerCheckout:  Boolean(g.allowCustomerCheckout),
          allowSubscriptionBilling: Boolean(g.allowSubscriptionBilling),
        }));
        setGateways(mapped);
      })
      .catch(() => {});
  }, [id]);

  const handleSuspend = async () => {
    setMenu(false);
    setSuspending(true);
    try {
      const result = await suspendSystemTenant(id);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      setTenant((prev) => ({ ...prev, status: 'Suspended' }));
      toast.success('Tenant suspended');
    } catch {
      toast.error('Failed to suspend tenant');
    } finally {
      setSuspending(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const result = await softDeleteSystemTenant(id);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Tenant deleted');
      router.push(back);
    } catch {
      toast.error('Failed to delete tenant');
    } finally {
      setDeleting(false);
      setDel(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1200px]">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => router.push(back)}
            aria-label="Go back"
            className="mt-1 text-black transition-opacity hover:opacity-70"
          >
            <ArrowLeft className="size-6" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-[26px] font-bold">{tenant.name}</h1>
              <span className={cn(
                'rounded-full px-3 py-1 text-[12px] font-medium',
                tenant.status === 'Active' ? 'bg-[#eafaf0] text-[#22a45d]' :
                tenant.status === 'Suspended' ? 'bg-[#fef0f0] text-[#eb0000]' :
                'bg-[#f6f8fb] text-brand-gray-500'
              )}>
                {tenant.status}
              </span>
            </div>
            <p className="text-[14px] text-brand-gray-500">
              {tenant.domain}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push(`/system/tenants/${id}/edit`)}
            className="flex items-center gap-2 rounded-[8px] bg-[#f6f8fb] px-4 py-2 text-[13px] font-medium hover:bg-[#eef1f6]"
          >
            <SquarePen className="size-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-label="More actions"
            aria-expanded={menu}
            className="flex size-9 items-center justify-center rounded-[8px] bg-[#f6f8fb] hover:bg-[#eef1f6]"
          >
            <MoreHorizontal className="size-4" />
          </button>

          {menu && (
            <div
              className="absolute top-11 right-0 z-10 w-[160px] overflow-hidden rounded-[10px] border border-[#eee] bg-white py-1 shadow-lg"
              onMouseLeave={() => setMenu(false)}
            >
              <button
                type="button"
                onClick={handleSuspend}
                disabled={suspending}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-[13px] text-[#ff8d28] hover:bg-[#fff7ef] disabled:opacity-50"
              >
                <Ban className="size-4" />
                {suspending ? 'Suspending…' : 'Suspend'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  setDel(true);
                }}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-[13px] text-[#eb0000] hover:bg-[#fdf0f0]"
              >
                <Trash2 className="size-4" />
                Delete Tenant
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className={cn('flex flex-col gap-3 rounded-[14px] p-5', s.bg)}
          >
            <div className="flex items-start justify-between">
              <p className="text-[14px] text-brand-gray-600">{s.label}</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-white">
                <ArrowUpRight className="size-4" />
              </span>
            </div>
            <p className="text-[28px] font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-1 rounded-full bg-[#f6f8fb] p-1 text-[13px]">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'rounded-full px-5 py-2 transition-colors',
              tab === t
                ? 'bg-white font-medium text-brand-blue shadow-sm'
                : 'text-brand-gray-500'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'Overview' ? (
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-[14px] border border-[#eee] p-6">
            <h2 className="text-[18px] font-bold">Contact Information</h2>
            <div className="mt-5 flex flex-col gap-5">
              <DetailRow icon={Mail} label="Email" value={tenant.email ?? '—'} />
              <DetailRow icon={Phone} label="Phone" value={tenant.phone ?? '—'} />
              <DetailRow icon={Globe} label="Custom Domain" value={tenant.domain || '—'} />
            </div>
          </div>

          <div className="rounded-[14px] border border-[#eee] p-6">
            <h2 className="text-[18px] font-bold">Account Details</h2>
            <div className="mt-5 flex flex-col gap-5">
              <DetailRow icon={Tag} label="Slug" value={tenant.slug || tenant.id || '—'} />
              <DetailRow icon={CalendarDays} label="Created" value={tenant.createdAt || '—'} />
              <DetailRow icon={CalendarDays} label="Last Active" value={tenant.lastActive ?? '—'} />
            </div>
          </div>

          {gateways.length > 0 && (
            <div className="rounded-[14px] border border-[#eee] p-6 lg:col-span-2">
              <h2 className="text-[18px] font-bold">Payment Gateways</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-[12px]">
                  <thead>
                    <tr className="border-b border-[#f2f2f2] text-left text-brand-gray-500">
                      {['Gateway', 'Status', 'Primary', 'Checkout', 'Billing', 'Actions'].map((h) => (
                        <th key={h} className="pb-2 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {gateways.map((g) => (
                      <tr key={g.id} className="border-b border-[#f2f2f2]">
                        <td className="py-3 font-medium">{g.displayName}</td>
                        <td className={cn('py-3 font-medium', g.active ? 'text-[#34a853]' : 'text-brand-gray-400')}>
                          {g.active ? 'Active' : 'Inactive'}
                        </td>
                        <td className="py-3">{g.primaryGateway ? 'Yes' : 'No'}</td>
                        <td className="py-3">{g.allowCustomerCheckout ? 'Yes' : 'No'}</td>
                        <td className="py-3">{g.allowSubscriptionBilling ? 'Yes' : 'No'}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await setSystemTenantGatewayActive(id, g.id, !g.active);
                                  setGateways((prev) => prev.map((x) => x.id === g.id ? { ...x, active: !g.active } : x));
                                  toast.success(`Gateway ${g.active ? 'deactivated' : 'activated'}.`);
                                } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed.'); }
                              }}
                              className="text-brand-blue hover:opacity-70"
                            >
                              {g.active ? 'Deactivate' : 'Activate'}
                            </button>
                            {!g.primaryGateway && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await setSystemTenantPrimaryGateway(id, g.id);
                                    setGateways((prev) => prev.map((x) => ({ ...x, primaryGateway: x.id === g.id })));
                                    toast.success('Primary gateway set.');
                                  } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed.'); }
                                }}
                                className="text-brand-gray-500 hover:opacity-70"
                              >
                                Set Primary
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <GatewayAssignPanel tenantId={id} onAssigned={() => {
                getSystemTenantPaymentGateways(id).then((data) => {
                  const mapped: PaymentGateway[] = data.map((g) => ({
                    ...g, id: String(g.id ?? ''), gatewayType: String(g.gatewayType ?? ''),
                    displayName: String(g.displayName ?? g.gatewayType ?? ''), active: Boolean(g.active),
                    primaryGateway: Boolean(g.primaryGateway), allowCustomerCheckout: Boolean(g.allowCustomerCheckout),
                    allowSubscriptionBilling: Boolean(g.allowSubscriptionBilling),
                  }));
                  setGateways(mapped);
                }).catch(() => {});
              }} />
            </div>
          )}
        </div>
      ) : tab === 'Management' ? (
        <ManagementTab id={id} />
      ) : tab === 'Members' ? (
        <MembersTab id={id} />
      ) : tab === 'Giving' ? (
        <GivingTab id={id} tenantName={tenant.name} />
      ) : tab === 'Groups' ? (
        <GroupsTab id={id} />
      ) : tab === 'Events' ? (
        <EventsTab id={id} />
      ) : tab === 'Billing' ? (
        <BillingTab id={id} />
      ) : tab === 'Subscription' ? (
        <SystemSubscriptionTab id={id} />
      ) : tab === 'Domain' ? (
        <DomainTab id={id} />
      ) : (
        <div className="mt-6 flex flex-col items-center gap-2 rounded-[14px] border border-dashed border-[#ddd] py-16 text-center">
          <Slash className="size-6 text-brand-gray-400" />
          <p className="text-[14px] font-medium">No {tab.toLowerCase()} to show yet</p>
          <p className="max-w-[320px] text-[12px] text-brand-gray-500">
            This tenant&apos;s {tab.toLowerCase()} will appear here.
          </p>
        </div>
      )}

      {/* ConfirmModal renders the design's "Are you sure? / can't be undone". */}
      <ConfirmModal
        open={del}
        onOpenChange={setDel}
        onConfirm={handleDelete}
      />
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            getSystemTenant(id).then((t: SystemTenant | null) => { if (t) setTenant(t); }).catch(() => {});
          }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}

function UnavailableTab({ label }: { label: string }) {
  return (
    <div className="mt-6 rounded-[14px] border border-[#eee] p-10 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#f0f4ff]">
        <Slash className="size-5 text-brand-blue/50" />
      </div>
      <h2 className="mt-4 text-[15px] font-semibold text-[#1a1a1a]">{label} data not available</h2>
      <p className="mt-2 mx-auto max-w-sm text-[13px] leading-relaxed text-brand-gray-500">
        System-level access to tenant {label.toLowerCase()} data is not yet supported by the backend.
        This will be available once the backend adds these endpoints.
      </p>
    </div>
  );
}

function ManagementTab({ id }: { id: string }) {
  const [data, setData] = useState<SystemTenantManagementResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [reissuing, setReissuing] = useState(false);
  const [activating, setActivating] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  useEffect(() => {
    getSystemTenantManagement(id).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const handleReissue = async () => {
    setReissuing(true);
    try {
      const result = await reissueSystemTenantInvitation(id);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Invitation reissued.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not reissue invitation.');
    } finally {
      setReissuing(false);
    }
  };

  const handleActivate = async () => {
    setActivating(true);
    try {
      const result = await activateSystemTenant(id);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Tenant activated.');
      if (data) setData({ ...data, tenant: { ...data.tenant, status: 'ACTIVE', active: true } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not activate tenant.');
    } finally {
      setActivating(false);
    }
  };

  if (loading) {
    return <div className="mt-6 flex justify-center py-10 text-[13px] text-brand-gray-400">Loading…</div>;
  }

  if (!data) {
    return <div className="mt-6 rounded-[14px] border border-[#eee] p-6 text-[13px] text-brand-gray-400">No management data available.</div>;
  }

  const { tenant: t, administrator: admin } = data;

  return (
    <div className="mt-6 flex flex-col gap-5">
      <div className="rounded-[14px] border border-[#eee] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[18px] font-bold">Tenant Details</h2>
          <div className="flex gap-2">
            {!t.active && (
              <Button size="sm" onClick={() => void handleActivate()} disabled={activating} className="gap-1.5">
                {activating ? 'Activating…' : 'Activate Tenant'}
              </Button>
            )}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: 'Name', value: t.name },
            { label: 'Short Name', value: t.shortName ?? '—' },
            { label: 'Legal Name', value: t.legalName ?? '—' },
            { label: 'Slug', value: t.slug },
            { label: 'Status', value: t.status },
            { label: 'Billing Email', value: t.billingEmail ?? '—' },
            { label: 'Country', value: t.countryCode ?? '—' },
            { label: 'Currency', value: t.currency ?? '—' },
            { label: 'Custom Domain', value: t.customDomain ?? '—' },
            { label: 'Domain Verified', value: t.customDomainVerified ? 'Yes' : 'No' },
            { label: 'Last Activity', value: t.lastActivityAt ? new Date(t.lastActivityAt).toLocaleDateString() : '—' },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-0.5">
              <span className="text-[11px] text-brand-gray-500">{label}</span>
              <span className="text-[13px] font-medium">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-[14px] border border-[#eee] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[18px] font-bold">Administrator</h2>
          {data.canReissueInvitation && (
            <Button size="sm" variant="outline" onClick={() => void handleReissue()} disabled={reissuing} className="gap-1.5">
              {reissuing ? 'Sending…' : 'Reissue Invitation'}
            </Button>
          )}
        </div>
        {admin ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { label: 'Display Name', value: admin.displayName ?? '—' },
              { label: 'Email', value: admin.email },
              { label: 'Status', value: admin.status },
              { label: 'First Login Required', value: admin.firstLoginRequired ? 'Yes' : 'No' },
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-col gap-0.5">
                <span className="text-[11px] text-brand-gray-500">{label}</span>
                <span className="text-[13px] font-medium">{value}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-brand-gray-400">No administrator assigned.</p>
        )}
        {!data.canReissueInvitation && data.reissueUnavailableReason && (
          <p className="mt-3 text-[12px] text-brand-gray-400">{data.reissueUnavailableReason}</p>
        )}
      </div>
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            getSystemTenantManagement(id).then(setData).catch(() => {});
          }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}

function SystemSubscriptionTab({ id }: { id: string }) {
  const [sub, setSub] = useState<Record<string, unknown> | null>(null);
  const [lifecycle, setLifecycle] = useState<Record<string, unknown> | null>(null);
  const [merchant, setMerchant] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  useEffect(() => {
    Promise.all([
      getSystemTenantSubscription(id).catch(() => null),
      getSystemTenantSubscriptionLifecycle(id).catch(() => null),
      getSystemTenantMerchantAccount(id).catch(() => null),
    ])
      .then(([s, lc, m]) => {
        if (s) setSub(s as Record<string, unknown>);
        if (lc) setLifecycle(lc);
        if (m) setMerchant(m);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="mt-6 flex justify-center py-10 text-[13px] text-brand-gray-400">Loading…</div>;

  const renderKV = (data: Record<string, unknown>, title: string) => (
    <div className="rounded-[14px] border border-[#eee] p-6">
      <h2 className="mb-4 text-[18px] font-bold">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2 text-[13px]">
        {Object.entries(data)
          .filter(([, v]) => v != null && v !== '' && typeof v !== 'object')
          .map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <span className="text-[11px] text-brand-gray-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
              <span className="font-medium">{String(v)}</span>
            </div>
          ))}
      </div>
    </div>
  );

  const handleUpdateMerchant = async (payload: Record<string, unknown>) => {
    try {
      const result = await updateSystemTenantMerchantAccount(id, payload);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Merchant account updated.');
      getSystemTenantMerchantAccount(id).then((m) => { if (m) setMerchant(m); }).catch(() => {});
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  return (
    <div className="mt-6 flex flex-col gap-5">
      {sub ? renderKV(sub, 'Subscription') : <p className="text-[13px] text-brand-gray-400">No subscription data.</p>}
      {lifecycle && renderKV(lifecycle, 'Subscription Lifecycle')}
      {merchant ? (
        <MerchantAccountEditor merchant={merchant} onSave={handleUpdateMerchant} />
      ) : (
        <p className="text-[13px] text-brand-gray-400">No merchant account data.</p>
      )}
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            getSystemTenantMerchantAccount(id).then((m) => { if (m) setMerchant(m); }).catch(() => {});
          }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}

function MerchantAccountEditor({ merchant, onSave }: { merchant: Record<string, unknown>; onSave: (p: Record<string, unknown>) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const stringFields = Object.entries(merchant)
    .filter(([, v]) => v != null && v !== '' && typeof v !== 'object')
    .map(([k]) => k);

  useEffect(() => {
    const f: Record<string, string> = {};
    stringFields.forEach((k) => { f[k] = String(merchant[k] ?? ''); });
    setForm(f);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [merchant]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(form);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-[14px] border border-[#eee] p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[18px] font-bold">Merchant Account</h2>
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className="text-[13px] font-medium text-brand-blue hover:opacity-70">Edit</button>
        )}
      </div>
      {editing ? (
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {stringFields.map((k) => (
              <div key={k} className="flex flex-col gap-1">
                <label className="text-[11px] text-brand-gray-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</label>
                <input
                  value={form[k] ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))}
                  className="h-[36px] rounded-[6px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={() => setEditing(false)} className="text-[13px] text-brand-gray-500 hover:opacity-70">Cancel</button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="flex h-[38px] items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 text-[13px]">
          {stringFields.map((k) => (
            <div key={k} className="flex flex-col gap-0.5">
              <span className="text-[11px] text-brand-gray-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
              <span className="font-medium">{String(merchant[k])}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DomainTab({ id }: { id: string }) {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  useEffect(() => {
    getSystemTenantDomainReactivation(id).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const handleApprove = async () => {
    setApproving(true);
    try {
      const result = await approveSystemTenantDomainReactivation(id);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Domain reactivation approved.');
      const updated = await getSystemTenantDomainReactivation(id);
      setData(updated);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not approve reactivation.');
    } finally {
      setApproving(false);
    }
  };

  if (loading) return <div className="mt-6 flex justify-center py-10 text-[13px] text-brand-gray-400">Loading…</div>;

  if (!data || Object.keys(data).length === 0) {
    return (
      <div className="mt-6 rounded-[14px] border border-[#eee] p-6">
        <p className="text-[13px] text-brand-gray-400">No domain reactivation request pending.</p>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-[14px] border border-[#eee] p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-[18px] font-bold">Domain Reactivation</h2>
        <Button size="sm" onClick={() => void handleApprove()} disabled={approving}>
          {approving ? 'Approving…' : 'Approve Reactivation'}
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 text-[13px]">
        {Object.entries(data)
          .filter(([, v]) => v != null && v !== '' && typeof v !== 'object')
          .map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <span className="text-[11px] text-brand-gray-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
              <span className="font-medium">{String(v)}</span>
            </div>
          ))}
      </div>
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            getSystemTenantDomainReactivation(id).then(setData).catch(() => {});
          }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}

function MembersTab(_: { id: string }) {
  return <UnavailableTab label="Members" />;
}

function GivingTab(_: { id: string; tenantName: string }) {
  return <UnavailableTab label="Giving" />;
}

function GroupsTab(_: { id: string }) {
  return <UnavailableTab label="Groups" />;
}

function EventsTab(_: { id: string }) {
  return <UnavailableTab label="Events" />;
}

function BillingTab(_: { id: string }) {
  return <UnavailableTab label="Billing" />;
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[#f6f8fb]">
        <Icon className="size-4 text-brand-gray-500" />
      </span>
      <div>
        <p className="text-[12px] text-brand-gray-500">{label}</p>
        <p className="text-[15px] font-semibold text-[#222]">{value}</p>
      </div>
    </div>
  );
}
