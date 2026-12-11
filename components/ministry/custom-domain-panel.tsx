'use client';

import { useState } from 'react';
import { RefreshCw, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { LoadError } from '@/components/shared/load-error';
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

const DNS_PENDING_STATUSES = ['PENDING_DNS_CONFIGURATION', 'DNS_VERIFICATION_PENDING', 'DNS_VERIFICATION_FAILED'];

const STEPS = [
  { label: 'Prepare DNS records', desc: 'Enter your domain above and click "Prepare DNS records". The system will generate the DNS entries you need to add.' },
  { label: 'Add records at your DNS provider', desc: 'Log in to your domain registrar or DNS provider and add the records exactly as shown.' },
  { label: 'Verify DNS', desc: 'Once added, click "Verify DNS". DNS changes can take up to 48 hours to propagate globally.' },
  { label: 'Go live', desc: 'After verification the domain is set up. The status above shows when it is ready.' },
];

function statusColor(status: string) {
  if (status === 'READY') return 'bg-[#e6f9ee] text-[#22a45d]';
  if (status === 'FAILED' || status === 'DISABLED') return 'bg-[#fff0ee] text-[#e53e3e]';
  return 'bg-[#fff8e6] text-[#e6900a]';
}

function isVerified(result: CustomDomainStatusResponse) {
  return result.customDomainVerified === true || result.status === 'READY' || result.status === 'DNS_VERIFIED';
}

/** Connects the church's own domain: prepare the DNS records, then verify them. */
export function CustomDomainPanel() {
  const current = useLoad(getTenantCustomDomainStatus);
  const [domain, setDomain] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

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

  const { status, claimId, message, requiredDnsRecords: records = [] } = current.data;
  const domainInput = domain ?? current.data.domain ?? '';
  const canVerify = Boolean(claimId && status && DNS_PENDING_STATUSES.includes(status));
  const canReactivate = status === 'DISABLED' || status === 'FAILED';

  const prepare = (e: React.FormEvent) => {
    e.preventDefault();
    if (!domainInput.trim()) return;
    void run(
      () => prepareTenantCustomDomain({ domain: domainInput.trim() }),
      () => toast.success('DNS records prepared. Add them at your DNS provider.'),
      'Could not prepare the domain.'
    );
  };

  const verify = () => {
    if (!claimId) return;
    void run(
      () => verifyTenantCustomDomain(claimId),
      (result) => {
        if (result && isVerified(result)) toast.success('Domain verified.');
        else toast.info(result?.message ?? 'The domain is not verified yet. Check the status shown here.');
      },
      'DNS verification failed.'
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
      <div className="rounded-[14px] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-brand-gray-500">Current domain</p>
            <p className="mt-1 break-all text-[18px] font-bold text-[#1a1a1a]">
              {current.data.domain || 'Not configured'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {status && (
              <span className={cn('rounded-full px-3 py-1 text-[12px] font-semibold', statusColor(status))}>
                {status.replace(/_/g, ' ')}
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

        {status === 'READY' && (
          <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-[#e6f9ee] px-4 py-3">
            <CheckCircle2 className="size-4 shrink-0 text-[#22a45d]" />
            <p className="text-[13px] text-[#22a45d]">
              Your custom domain is active and serving your public site.
            </p>
          </div>
        )}

        {message && <p className="mt-3 text-[13px] text-brand-gray-500">{message}</p>}
      </div>

      <div className="rounded-[14px] bg-white p-6">
        <h2 className="mb-4 text-[16px] font-semibold">
          {current.data.domain ? 'Update domain' : 'Configure domain'}
        </h2>
        <form onSubmit={prepare} className="flex gap-3">
          <Input
            value={domainInput}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="church.example.org"
            aria-label="Domain"
            className="flex-1"
            required
          />
          <Button type="submit" disabled={working || !domainInput.trim()}>
            {working && <Loader2 className="mr-2 size-4 animate-spin" />}
            Prepare DNS records
          </Button>
        </form>
      </div>

      {records.length > 0 && (
        <div className="rounded-[14px] bg-white p-6">
          <h2 className="mb-1 text-[16px] font-semibold">Required DNS records</h2>
          <p className="mb-4 text-[13px] text-brand-gray-500">
            Add these exact records at your DNS provider. Changes may take up to 48 hours to propagate.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[12px] font-medium text-brand-gray-500">
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2">Value</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec, i) => (
                  <tr key={i} className="border-b border-[#f9f9f9]">
                    <td className="py-3 pr-4">
                      <span className="rounded-[4px] bg-[#f4f4f4] px-2 py-0.5 font-mono text-[11px]">
                        {rec.type}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[12px] text-[#333]">{rec.name}</td>
                    <td className="py-3 font-mono text-[12px] text-[#333] break-all">{rec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(canVerify || canReactivate) && (
        <div className="flex gap-3">
          {canVerify && (
            <Button onClick={verify} disabled={working}>
              {working && <Loader2 className="mr-2 size-4 animate-spin" />}
              Verify DNS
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

      <div className="rounded-[14px] bg-white p-6">
        <h2 className="mb-4 text-[16px] font-semibold">How to connect your domain</h2>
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
      {stepUpDialog}
    </div>
  );
}
