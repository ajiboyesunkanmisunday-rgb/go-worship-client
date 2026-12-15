'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  getSystemTenant,
  getSystemTenantPaymentGateways,
  getSystemTenantManagement,
  reissueSystemTenantInvitation,
  getSystemTenantSubscription,
  getSystemTenantSubscriptionLifecycle,
  getSystemTenantDomainReactivation,
  approveSystemTenantDomainReactivation,
  type SystemTenant,
} from '@/lib/api/system';
import { ApiError } from '@/lib/api/client';
import { useLoad, type Load } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { SectionHeading } from '@/components/shared/section-heading';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Globe,
  Mail,
  Phone,
  Tag,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { TenantMerchantPanel } from '@/components/system/tenant-merchant-panel';
import { TenantLifecycle } from './tenant-lifecycle';

/**
 * System → Tenant detail page. Header with status badge and lifecycle actions, two
 * stat cards, and three tabs: Overview (contact, account and registration details,
 * administrator, payment gateways), Subscription and Domain. Church-side data such as
 * members, giving, groups, events and media belongs to the church admin portal.
 */

const TABS = ['Overview', 'Subscription', 'Domain'] as const;
type Tab = (typeof TABS)[number];

function buildStats(t: SystemTenant, planName?: string) {
  return [
    { label: 'Admin Users', value: t.adminUsers != null ? String(t.adminUsers) : '—', bg: 'bg-[#f6f8fb]' },
    { label: 'Current Plan', value: planName || t.plan || '—', bg: 'bg-[#eef2fb]' },
  ];
}

/** For records that may not exist: a 404 means there is none, anything else is a failed load. */
function noneWhenMissing<T>(request: Promise<T>): Promise<T | null> {
  return request.catch((e) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  });
}

const LOADING = <div className="mt-6 flex justify-center py-10 text-[13px] text-brand-gray-400">Loading…</div>;

export function TenantDetail({
  id,
  inDialog = false,
  onChanged,
}: {
  id: string;
  inDialog?: boolean;
  onChanged?: () => void;
}) {
  const router = useRouter();
  const back = '/system/tenants';
  const [tab, setTab] = useState<Tab>('Overview');
  const tenantLoad = useLoad(useCallback(() => getSystemTenant(id), [id]));
  const management = useLoad(useCallback(() => getSystemTenantManagement(id), [id]));
  const gateways = useLoad(useCallback(() => getSystemTenantPaymentGateways(id), [id]));
  const subscription = useLoad(useCallback(() => noneWhenMissing(getSystemTenantSubscription(id)), [id]));
  const tenant = tenantLoad.data;

  if (!tenant) {
    return (
      <div className="mx-auto w-full max-w-[1200px]">
        {!inDialog && (
          <button
            type="button"
            onClick={() => router.push(back)}
            aria-label="Go back"
            className="text-black transition-opacity hover:opacity-70"
          >
            <ArrowLeft className="size-6" />
          </button>
        )}
        {tenantLoad.failed ? (
          <LoadError className="mt-6" message="This tenant could not be loaded." onRetry={tenantLoad.reload} />
        ) : (
          LOADING
        )}
      </div>
    );
  }

  const stats = buildStats(tenant, subscription.data?.planName);

  return (
    <div className="mx-auto w-full max-w-[1200px]">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {!inDialog && (
            <button
              type="button"
              onClick={() => router.push(back)}
              aria-label="Go back"
              className="mt-1 text-black transition-opacity hover:opacity-70"
            >
              <ArrowLeft className="size-6" />
            </button>
          )}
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
        <TenantLifecycle
          tenant={tenant}
          onChanged={() => {
            tenantLoad.reload();
            management.reload();
            onChanged?.();
          }}
        />
      </div>

      {/* Stat cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <SectionHeading>Contact Information</SectionHeading>
            <div className="mt-5 flex flex-col gap-5">
              <DetailRow icon={Mail} label="Email" value={tenant.email ?? '—'} />
              <DetailRow icon={Phone} label="Phone" value={tenant.phone ?? '—'} />
              <DetailRow icon={Globe} label="Custom Domain" value={tenant.domain || '—'} />
            </div>
          </div>

          <div className="rounded-[14px] border border-[#eee] p-6">
            <SectionHeading>Account Details</SectionHeading>
            <div className="mt-5 flex flex-col gap-5">
              <DetailRow icon={Tag} label="Slug" value={tenant.slug || tenant.id || '—'} />
              <DetailRow icon={CalendarDays} label="Created" value={tenant.createdAt || '—'} />
              <DetailRow icon={CalendarDays} label="Last Active" value={tenant.lastActive ?? '—'} />
            </div>
            <TenantRegistration management={management} />
          </div>

          <AdministratorCard management={management} />

          <div className="rounded-[14px] border border-[#eee] p-6 lg:col-span-2">
            <SectionHeading>Payment Gateways</SectionHeading>
            {gateways.failed ? (
              <LoadError className="mt-4" message="Payment gateways could not be loaded." onRetry={gateways.reload} />
            ) : !gateways.data ? (
              <p className="mt-4 text-[13px] text-brand-gray-400">Loading…</p>
            ) : gateways.data.length === 0 ? (
              <p className="mt-4 text-[13px] text-brand-gray-400">No payment gateways are assigned to this tenant.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-[12px]">
                  <thead>
                    <tr className="border-b border-[#f2f2f2] text-left text-brand-gray-500">
                      {['Gateway', 'Status', 'Primary', 'Checkout', 'Billing'].map((h) => (
                        <th key={h} className="pb-2 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {gateways.data.map((g, i) => (
                      <tr key={g.id ?? i} className="border-b border-[#f2f2f2]">
                        <td className="py-3 font-medium">{g.displayName ?? g.gatewayType ?? '—'}</td>
                        <td className={cn('py-3 font-medium', g.active ? 'text-[#34a853]' : 'text-brand-gray-400')}>
                          {g.active ? 'Active' : 'Inactive'}
                        </td>
                        <td className="py-3">{g.primaryGateway ? 'Yes' : 'No'}</td>
                        <td className="py-3">{g.allowCustomerCheckout ? 'Yes' : 'No'}</td>
                        <td className="py-3">{g.allowSubscriptionBilling ? 'Yes' : 'No'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : tab === 'Subscription' ? (
        <SystemSubscriptionTab id={id} />
      ) : (
        <DomainTab id={id} />
      )}

    </div>
  );
}

type Management = Load<Awaited<ReturnType<typeof getSystemTenantManagement>>>;

const FIELD_GRID = 'grid gap-4 sm:grid-cols-2';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] text-brand-gray-500">{label}</span>
      <span className="break-words text-[13px] font-medium">{value}</span>
    </div>
  );
}

const shortDate = (value?: string) => (value ? new Date(value).toLocaleDateString() : '—');

/** Registration details that the contact and account rows above do not already show. */
function TenantRegistration({ management }: { management: Management }) {
  const { data, failed, reload } = management;
  if (!data) {
    return failed ? (
      <LoadError className="mt-5" message="The registration details could not be loaded." onRetry={reload} />
    ) : (
      <p className="mt-5 text-[13px] text-brand-gray-400">Loading…</p>
    );
  }
  const t = data.tenant;
  return (
    <div className={cn(FIELD_GRID, 'mt-5 border-t border-[#f2f2f2] pt-5')}>
      <Field label="Short Name" value={t.shortName ?? '—'} />
      <Field label="Legal Name" value={t.legalName ?? '—'} />
      <Field label="Tenant ID" value={t.id} />
      <Field label="Hosted Address" value={t.subDomain ? `${t.subDomain}.go-worship.com` : '—'} />
      <Field label="Domain Verified" value={t.customDomainVerified ? 'Yes' : 'No'} />
      <Field label="Billing Email" value={t.billingEmail ?? '—'} />
      <Field label="Country" value={t.countryCode ?? '—'} />
      <Field label="Currency" value={t.currency ?? '—'} />
      <Field label="Updated" value={shortDate(t.updatedAt)} />
    </div>
  );
}

function AdministratorCard({ management }: { management: Management }) {
  const { data, reload } = management;
  const id = data?.tenant.id;
  const [reissuing, setReissuing] = useState(false);
  const [confirmingReissue, setConfirmingReissue] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const handleReissue = async () => {
    if (!id) return;
    setReissuing(true);
    try {
      const result = await reissueSystemTenantInvitation(id);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Invitation reissued.');
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not reissue invitation.');
    } finally {
      setReissuing(false);
    }
  };

  if (!data) return null;
  const admin = data.administrator;

  return (
    <div className="rounded-[14px] border border-[#eee] p-6">
      <div className="mb-4 flex items-center justify-between">
        <SectionHeading>Administrator</SectionHeading>
      </div>
      {admin ? (
        <div className={FIELD_GRID}>
          <Field label="Display Name" value={admin.displayName ?? '—'} />
          <Field label="Email" value={admin.email} />
          <Field label="Status" value={admin.status} />
          <Field label="First Login Required" value={admin.firstLoginRequired ? 'Yes' : 'No'} />
        </div>
      ) : (
        <p className="text-[13px] text-brand-gray-400">No administrator assigned.</p>
      )}
      <div className="mt-5 border-t border-[#f2f2f2] pt-5">
        <h3 className="text-[15px] font-semibold">First-login invitation</h3>
        <p className="mt-1 text-[13px] text-brand-gray-500">
          Send a fresh invitation to the existing administrator. Previous links stay invalid. An established
          password is never reset by this action.
        </p>
        <p className="mt-1 text-[13px] text-brand-gray-500">
          Wait at least 60 seconds after the last invitation, then refresh these details.
        </p>
        {!data.canReissueInvitation && data.reissueUnavailableReason && (
          <p className="mt-2 text-[12px] text-brand-gray-400">{data.reissueUnavailableReason}</p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            size="sm"
            onClick={() => setConfirmingReissue(true)}
            disabled={!data.canReissueInvitation || reissuing}
          >
            {reissuing ? 'Sending…' : 'Reissue invitation'}
          </Button>
          <Button size="sm" variant="outline" onClick={reload}>
            Refresh details
          </Button>
        </div>
      </div>
      <ConfirmModal
        open={confirmingReissue}
        onOpenChange={setConfirmingReissue}
        description="A new invitation will be emailed to the administrator."
        onConfirm={() => {
          setConfirmingReissue(false);
          void handleReissue();
        }}
      />
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            toast.success('Invitation reissued.');
            reload();
          }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}

function SystemSubscriptionTab({ id }: { id: string }) {
  const subscription = useLoad(useCallback(() => noneWhenMissing(getSystemTenantSubscription(id)), [id]));
  const lifecycle = useLoad(useCallback(() => noneWhenMissing(getSystemTenantSubscriptionLifecycle(id)), [id]));

  const renderKV = (data: Record<string, unknown>, title: string) => (
    <div className="rounded-[14px] border border-[#eee] p-6">
      <SectionHeading className="mb-4">{title}</SectionHeading>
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

  return (
    <div className="mt-6 flex flex-col gap-5">
      {subscription.failed ? (
        <LoadError message="The subscription could not be loaded." onRetry={subscription.reload} />
      ) : subscription.loading ? (
        <p className="text-[13px] text-brand-gray-400">Loading…</p>
      ) : subscription.data ? (
        renderKV(subscription.data, 'Subscription')
      ) : (
        <p className="text-[13px] text-brand-gray-400">This tenant has no subscription.</p>
      )}
      {lifecycle.failed ? (
        <LoadError message="The subscription history could not be loaded." onRetry={lifecycle.reload} />
      ) : (
        lifecycle.data && renderKV(lifecycle.data, 'Subscription Lifecycle')
      )}
      <TenantMerchantPanel tenantId={id} />
    </div>
  );
}

function DomainTab({ id }: { id: string }) {
  const { data, loading, failed, reload } = useLoad(
    useCallback(() => noneWhenMissing(getSystemTenantDomainReactivation(id)), [id])
  );
  const [approving, setApproving] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const handleApprove = async () => {
    setApproving(true);
    try {
      const result = await approveSystemTenantDomainReactivation(id);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Domain reactivation approved.');
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not approve reactivation.');
    } finally {
      setApproving(false);
    }
  };

  if (failed) {
    return <LoadError className="mt-6" message="The domain reactivation request could not be loaded." onRetry={reload} />;
  }

  if (loading) return LOADING;

  if (!data || data.requested === false || Object.keys(data).length === 0) {
    return (
      <div className="mt-6 rounded-[14px] border border-[#eee] p-6">
        <p className="text-[13px] text-brand-gray-400">No domain reactivation request pending.</p>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-[14px] border border-[#eee] p-6">
      <div className="mb-5 flex items-center justify-between">
        <SectionHeading>Domain Reactivation</SectionHeading>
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
            reload();
          }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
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
