'use client';

import { useEffect, useState } from 'react';
import { Globe, RefreshCw, Loader2, CheckCircle2, Database, Upload, ShieldCheck, Server } from 'lucide-react';
import {
  getTenantCustomDomainStatus,
  prepareTenantCustomDomain,
  verifyTenantCustomDomain,
  reactivateTenantCustomDomain,
} from '@/lib/api/tenant';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { VerifySensitiveAction } from '@/components/ui/verify-sensitive-action';
import { ActionErrorModal } from '@/components/ui/action-error-modal';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type DomainStatus = {
  status?: string;
  domain?: string;
  claimId?: string;
  message?: string;
  requiredDnsRecords?: Array<{ type: string; name: string; value: string }>;
};

const DNS_PENDING_STATUSES = ['PENDING_DNS_CONFIGURATION', 'DNS_VERIFICATION_PENDING', 'DNS_VERIFICATION_FAILED'];

function statusColor(status?: string) {
  if (!status) return 'bg-[#f5f5f5] text-brand-gray-500';
  if (status === 'READY' || status === 'ACTIVE') return 'bg-[#e6f9ee] text-[#22a45d]';
  if (status === 'FAILED' || status === 'DISABLED') return 'bg-[#fff0ee] text-[#e53e3e]';
  return 'bg-[#fff8e6] text-[#e6900a]';
}

export default function CustomDomainPage() {
  const [data, setData] = useState<DomainStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [domain, setDomain] = useState('');
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    getTenantCustomDomainStatus()
      .then((d) => {
        const r = d as DomainStatus;
        setData(r);
        if (r?.domain) setDomain(r.domain);
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handlePrepare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain.trim()) return;
    setWorking(true);
    try {
      const result = await prepareTenantCustomDomain({ domain: domain.trim() });
      setData(result as DomainStatus);
      toast.success('DNS records prepared. Add them at your DNS provider.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not prepare domain.');
    } finally {
      setWorking(false);
    }
  };

  const handleVerifyClick = () => {
    if (data?.claimId) setVerifyOpen(true);
  };

  const handleVerifyConfirm = async (_code: string) => {
    const claimId = data?.claimId;
    if (!claimId) return;
    try {
      const result = await verifyTenantCustomDomain(claimId);
      setData(result as DomainStatus);
      toast.success('DNS verification submitted.');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'DNS verification failed.';
      setErrorMsg(msg);
      setErrorOpen(true);
      throw e;
    }
  };

  const handleReactivate = async () => {
    setWorking(true);
    try {
      const result = await reactivateTenantCustomDomain();
      setData(result as DomainStatus);
      toast.success('Domain reactivated.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not reactivate domain.');
    } finally {
      setWorking(false);
    }
  };

  const status = data?.status;
  const records = data?.requiredDnsRecords ?? [];
  const canVerify = Boolean(data?.claimId && status && DNS_PENDING_STATUSES.includes(status));
  const canReactivate = status === 'DISABLED' || status === 'FAILED';
  const isReady = status === 'READY' || status === 'ACTIVE';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <Globe className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Custom domain</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Connect your own domain to your church&apos;s public website.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="size-6 animate-spin text-brand-blue" />
        </div>
      ) : (
        <>
          {/* Status card */}
          <div className="rounded-[14px] bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-brand-gray-500">Current domain</p>
                <p className="mt-1 text-[18px] font-bold text-[#1a1a1a]">
                  {data?.domain || 'Not configured'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {status && (
                  <span className={cn('rounded-full px-3 py-1 text-[12px] font-semibold', statusColor(status))}>
                    {status.replace(/_/g, ' ')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={load}
                  disabled={loading}
                  className="flex items-center gap-1.5 rounded-[8px] border border-[#e5e5e5] px-3 py-1.5 text-[13px] text-brand-gray-500 hover:text-black"
                >
                  <RefreshCw className="size-3.5" />
                  Refresh
                </button>
              </div>
            </div>

            {isReady && (
              <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-[#e6f9ee] px-4 py-3">
                <CheckCircle2 className="size-4 shrink-0 text-[#22a45d]" />
                <p className="text-[13px] text-[#22a45d]">
                  Your custom domain is active and serving your public site.
                </p>
              </div>
            )}

            {data?.message && (
              <p className="mt-3 text-[13px] text-brand-gray-500">{data.message}</p>
            )}
          </div>

          {/* Domain form */}
          <div className="rounded-[14px] bg-white p-6">
            <h2 className="mb-4 text-[16px] font-semibold">
              {data?.domain ? 'Update domain' : 'Configure domain'}
            </h2>
            <form onSubmit={handlePrepare} className="flex gap-3">
              <Input
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="church.example.org"
                className="flex-1"
                required
              />
              <Button type="submit" disabled={working || !domain.trim()}>
                {working && <Loader2 className="mr-2 size-4 animate-spin" />}
                Prepare DNS records
              </Button>
            </form>
          </div>

          {/* DNS records */}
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

          {/* Actions */}
          {(canVerify || canReactivate) && (
            <div className="flex gap-3">
              {canVerify && (
                <Button onClick={handleVerifyClick} disabled={working}>
                  {working && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Verify DNS
                </Button>
              )}
              {canReactivate && (
                <Button variant="outline" onClick={handleReactivate} disabled={working}>
                  {working && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Reactivate domain
                </Button>
              )}
            </div>
          )}

          {/* Guide */}
          <div className="rounded-[14px] bg-white p-6">
            <h2 className="mb-4 text-[16px] font-semibold">How to connect your domain</h2>
            <ol className="flex flex-col gap-4">
              {[
                { icon: Database, label: 'Prepare DNS records', desc: 'Enter your domain above and click "Prepare DNS records". The system will generate the DNS entries you need to add.' },
                { icon: Server, label: 'Add records at your DNS provider', desc: 'Log in to your domain registrar or DNS provider and add the CNAME or A records exactly as shown.' },
                { icon: Upload, label: 'Verify DNS', desc: 'Once added, click "Verify DNS". DNS changes can take up to 48 hours to propagate globally.' },
                { icon: ShieldCheck, label: 'Go live', desc: 'After verification your domain is active. An SSL certificate is issued automatically.' },
              ].map(({ icon: Icon, label, desc }, i) => (
                <li key={i} className="flex gap-4">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e9f0ff] text-[13px] font-bold text-brand-blue">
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
        </>
      )}

      <VerifySensitiveAction
        open={verifyOpen}
        onOpenChange={setVerifyOpen}
        onVerify={handleVerifyConfirm}
        actionLabel="Verify DNS ownership"
      />
      <ActionErrorModal
        open={errorOpen}
        onOpenChange={setErrorOpen}
        message={errorMsg ?? undefined}
      />
    </div>
  );
}
