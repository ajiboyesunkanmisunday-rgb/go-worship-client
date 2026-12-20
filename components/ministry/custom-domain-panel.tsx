'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { useEffect, useState } from 'react';
import { RefreshCw, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { DnsRecordsTable } from '@/components/shared/dns-records-table';
import { LoadError } from '@/components/shared/load-error';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  getTenantCustomDomainStatus,
  prepareTenantCustomDomain,
  verifyTenantCustomDomain,
  reactivateTenantCustomDomain,
  type CustomDomainStatusResponse,
} from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';
import { domainState, serverTime, type DomainTone } from '@/lib/custom-domain';

const STEPS = [
  { label: 'Prepare the records', desc: 'Enter your domain and select "Prepare DNS records". You are shown the entries to add, and they are emailed to you.' },
  { label: 'Add them at your DNS provider', desc: 'Sign in where your domain is managed and add each entry exactly as shown. Remove any other A record on the same name.' },
  { label: 'Check the records', desc: 'Select "Check my records". A new entry usually shows within minutes but can take longer. The request is valid for 24 hours.' },
  { label: 'Go live', desc: 'Once the records are confirmed the site and its certificate are set up for you.' },
];

const TONES: Record<DomainTone, string> = {
  waiting: 'bg-[#fff8e6] text-[#8a5a00]',
  working: 'bg-[#eef2ff] text-brand-blue',
  live: 'bg-[#e6f9ee] text-[#17794a]',
  problem: 'bg-[#fff0ee] text-[#c53030]',
};

const CHECKS = [
  ['ownership', 'Ownership (TXT)'],
  ['apexIpv4', 'Address (A)'],
  ['apexIpv6', 'Address (AAAA)'],
  ['www', 'www'],
] as const;

const REFRESH_WHILE_SETTING_UP_MS = 15_000;

function isVerified(result: CustomDomainStatusResponse) {
  return result.customDomainVerified === true || result.status === 'READY' || result.status === 'DNS_VERIFIED';
}

/** Connects the church's own domain: prepare the DNS records, then verify them. */
export function CustomDomainPanel() {
  const current = useLoad(getTenantCustomDomainStatus);
  const [domain, setDomain] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const [confirmingRestart, setConfirmingRestart] = useState(false);
  const state = domainState(current.data?.status, current.data?.expiresAt);
  const settingUp = state?.settingUp ?? false;
  const reload = current.reload;

  useEffect(() => {
    if (!settingUp) return;
    const timer = setInterval(reload, REFRESH_WHILE_SETTING_UP_MS);
    return () => clearInterval(timer);
  }, [settingUp, reload]);

  const run = async (
    change: () => Promise<CustomDomainStatusResponse>,
    report: (result?: CustomDomainStatusResponse) => void,
    failure: string
  ) => {
    setWorking(true);
    try {
      await runWithStepUp(change, (result) => {
        if (result?.success === false) toast.error(result.message ?? failure);
        else report(result);
        current.reload();
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : failure);
    } finally {
      setWorking(false);
    }
  };

  if (current.failed) {
    return <LoadError message="The custom domain status could not be loaded." onRetry={current.reload} />;
  }
  if (!current.data) {
    return (
      <div role="status" aria-label="Loading" className="flex justify-center py-10">
        <Loader2 className="size-6 animate-spin text-brand-blue" />
      </div>
    );
  }

  const { status, claimId, message, verification, requiredDnsRecords: records = [] } = current.data;
  const expiry = serverTime(current.data.expiresAt);
  const domainInput = domain ?? current.data.domain ?? '';
  const awaitingRecords = state?.awaitingRecords ?? false;
  const canVerify = Boolean(claimId && awaitingRecords);
  const checks = CHECKS.flatMap(([key, title]) => {
    const check = verification?.[key];
    return check?.required ? [{ title, ...check }] : [];
  });
  const canReactivate = status === 'DISABLED' || status === 'FAILED';

  const prepareRecords = () =>
    void run(
      () => prepareTenantCustomDomain({ domain: domainInput.trim() }),
      () => toast.success('DNS records prepared. Add them at your DNS provider.'),
      'Could not prepare the domain.'
    );

  const prepare = (e: React.FormEvent) => {
    e.preventDefault();
    if (!domainInput.trim()) return;
    // New records replace the ones already added, so ask before discarding a request that is still open.
    if (awaitingRecords) setConfirmingRestart(true);
    else prepareRecords();
  };

  const verify = () => {
    if (!claimId) return;
    void run(
      () => verifyTenantCustomDomain(claimId),
      (result) => {
        if (result && isVerified(result)) toast.success('Domain verified.');
        else toast.info(result?.message ?? 'The records are not showing yet. Wait a few minutes and check again.');
      },
      'Could not check the records.'
    );
  };

  const reactivate = () => {
    void run(
      reactivateTenantCustomDomain,
      (result) => toast.success(result?.message ?? 'Reactivation requested.'),
      'Could not reactivate the domain.'
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-brand-gray-500">Current domain</p>
            <p className="mt-1 break-all text-[18px] font-bold text-[#1a1a1a]">
              {current.data.domain || 'Not configured'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {state && (
              <span className={cn('rounded-full px-3 py-1 text-[12px] font-semibold', TONES[state.tone])}>
                {state.label}
              </span>
            )}
            <button
              type="button"
              onClick={current.reload}
              disabled={current.loading}
              className="flex items-center gap-1.5 rounded-[8px] border border-[#e5e5e5] px-3 py-1.5 text-[13px] text-brand-gray-500 hover:text-black"
            >
              <RefreshCw className="size-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {state && (
          <div role="status" className={cn('mt-4 flex items-start gap-2 rounded-[10px] px-4 py-3', TONES[state.tone])}>
            {state.tone === 'live' && <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
            <p className="text-[13px]">{state.detail}</p>
          </div>
        )}
        {awaitingRecords && expiry && (
          <p className="mt-3 text-[13px] text-brand-gray-500">
            Records are valid until{' '}
            {expiry.toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.
          </p>
        )}
        {message && <p className="mt-3 text-[13px] text-brand-gray-500">{message}</p>}
      </div>

      <div className="surface p-6">
        <SectionHeading className="mb-4">
          {current.data.domain ? 'Change domain or get new records' : 'Configure domain'}
        </SectionHeading>
        <form onSubmit={prepare} className="flex flex-wrap gap-3">
          <Input
            value={domainInput}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="church.example.org"
            aria-label="Domain"
            className="flex-1"
            required
          />
          <Button type="submit" variant={awaitingRecords ? 'outline' : 'default'} disabled={working || !domainInput.trim()}>
            {working && <Loader2 className="mr-2 size-4 animate-spin" />}
            Prepare DNS records
          </Button>
        </form>
      </div>

      {records.length > 0 && (
        <div className="surface p-6">
          <SectionHeading className="mb-1">Required DNS records</SectionHeading>
          <p className="mb-4 text-[13px] text-brand-gray-500">
            Add these exact records at your DNS provider. The emailed copy has the same list.
          </p>
          <DnsRecordsTable records={records} />
        </div>
      )}

      {checks.length > 0 && state?.tone !== 'live' && (
        <div className="surface p-6">
          <SectionHeading className="mb-4">Last check</SectionHeading>
          <ul className="flex flex-col gap-3">
            {checks.map((check) => (
              <li key={check.title} className="flex items-start gap-3 text-[13px]">
                {check.verified ? (
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#22a45d]" />
                ) : (
                  <XCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#c53030]" />
                )}
                <div className="min-w-0 break-all">
                  <p className="font-semibold text-[#1a1a1a]">
                    {check.title}: {check.verified ? 'found' : 'not found'}
                  </p>
                  {!check.verified && (
                    <p className="text-brand-gray-500">
                      {check.expected && <>Expected {check.expected}. </>}
                      {[check.actual ?? []].flat().length > 0 ? <>Found {[check.actual ?? []].flat().join(', ')}.</> : 'Nothing found.'}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(canVerify || canReactivate) && (
        <div className="flex gap-3">
          {canVerify && (
            <Button onClick={verify} disabled={working}>
              {working && <Loader2 className="mr-2 size-4 animate-spin" />}
              Check my records
            </Button>
          )}
          {canReactivate && (
            <Button variant="outline" onClick={reactivate} disabled={working}>
              {working && <Loader2 className="mr-2 size-4 animate-spin" />}
              Reactivate domain
            </Button>
          )}
        </div>
      )}

      <div className="surface p-6">
        <SectionHeading className="mb-4">How to connect your domain</SectionHeading>
        <ol className="flex flex-col gap-4">
          {STEPS.map(({ label, desc }, i) => (
            <li key={label} className="flex gap-4">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-blue/10 text-[13px] font-bold text-brand-blue">
                {i + 1}
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#1a1a1a]">{label}</p>
                <p className="mt-0.5 text-[13px] text-brand-gray-500">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <ConfirmModal
        open={confirmingRestart}
        onOpenChange={setConfirmingRestart}
        title="Get new records?"
        description="The new records replace the ones you have now, so anything you have already added must be updated. To check the records you have, select Cancel and then Check my records."
        confirmLabel="Get new records"
        onConfirm={() => {
          setConfirmingRestart(false);
          prepareRecords();
        }}
      />
      {stepUpDialog}
    </div>
  );
}
