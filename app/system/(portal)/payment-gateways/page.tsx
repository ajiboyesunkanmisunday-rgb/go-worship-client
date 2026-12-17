'use client';

import { useState, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getSystemPaymentGateways,
  createSystemPaymentGateway,
  setSystemPaymentGatewayActive,
  setSystemPlatformDefaultGateway,
  getSystemPaymentGatewayRuntime,
  setSystemPaymentGatewayRuntime,
  type SystemPaymentGateway,
  type GatewayRuntimeStatus,
} from '@/lib/api/system';
import { toast } from 'sonner';
import * as Dialog from '@radix-ui/react-dialog';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { LoadError } from '@/components/shared/load-error';
import { ListSkeleton } from '@/components/shared/list-skeleton';
import { ConfirmModal } from '@/components/shared/confirm-modal';

const CATALOG = [
  { type: 'LEADREMIT_PAY', name: 'LeadremitPay' },
  { type: 'STRIPE', name: 'Stripe' },
  { type: 'PAYPAL', name: 'PayPal' },
] as const;
const ENVIRONMENTS = ['LOCAL', 'SANDBOX', 'STAGING', 'PRODUCTION'] as const;
const label = (env: string) => env.charAt(0) + env.slice(1).toLowerCase();

export default function SystemPaymentGatewaysPage() {
  const [confirming, setConfirming] = useState<{ kind: 'environment' } | { kind: 'default'; gateway: SystemPaymentGateway } | null>(null);
  const [gateways, setGateways] = useState<SystemPaymentGateway[]>([]);
  const [runtime, setRuntime] = useState<GatewayRuntimeStatus | null>(null);
  const [environment, setEnvironment] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [setup, setSetup] = useState<(typeof CATALOG)[number] | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [activeOnCreate, setActiveOnCreate] = useState(false);
  const [defaultOnCreate, setDefaultOnCreate] = useState(true);
  const [formError, setFormError] = useState('');
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    // The runtime switch is separate from the catalog: when the API does not
    // offer it, the catalog still loads and the switch is hidden.
    const [list, runtimeState] = await Promise.allSettled([getSystemPaymentGateways(), getSystemPaymentGatewayRuntime()]);
    setLoadFailed(list.status === 'rejected');
    if (list.status === 'fulfilled') {
      setGateways(list.value);
      const current = runtimeState.status === 'fulfilled' ? runtimeState.value.environment : undefined;
      setEnvironment((prev) => prev || current || list.value.find((g) => g.platformDefault)?.environment || list.value[0]?.environment || '');
    }
    setRuntime(runtimeState.status === 'fulfilled' ? runtimeState.value : null);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const configured = gateways.filter((g) => g.environment === environment);
  const defaultProvider = configured.find((g) => g.platformDefault);

  const runWrite = async (action: () => Promise<unknown>, success: string, onFail: (message: string) => void) => {
    setBusy(true);
    try {
      const result = await action();
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success(success);
      setSetup(null);
      await load();
    } catch (err) {
      onFail(err instanceof Error ? err.message : 'The request failed.');
    } finally {
      setBusy(false);
    }
  };

  const requestSwitchRuntime = () => {
    if (!runtime || !environment || environment === runtime.environment || busy) return;
    setConfirming({ kind: 'environment' });
  };

  const handleSwitchRuntime = () => {
    if (!runtime || !environment || environment === runtime.environment || busy) return;
    void runWrite(
      () => setSystemPaymentGatewayRuntime({ expectedEnvironment: runtime.environment, environment }),
      'New payments now use the selected environment.',
      (m) => toast.error(m),
    );
  };

  const handleToggleActive = (gw: SystemPaymentGateway) => {
    if (!gw.id || busy) return;
    void runWrite(
      () => setSystemPaymentGatewayActive(gw.id as string, !gw.active),
      gw.active ? 'Gateway deactivated.' : 'Gateway activated.',
      (m) => toast.error(m),
    );
  };

  const handleSetDefault = (gw: SystemPaymentGateway) => {
    if (!gw.id || busy) return;
    void runWrite(
      () => setSystemPlatformDefaultGateway(gw.id as string, gw.environment),
      'Platform default gateway set.',
      (m) => toast.error(m),
    );
  };

  const openSetup = (item: (typeof CATALOG)[number]) => {
    setFormError('');
    setDisplayName(item.name);
    setActiveOnCreate(false);
    setDefaultOnCreate(true);
    setSetup(item);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!setup || busy) return;
    void runWrite(
      () => createSystemPaymentGateway({
        environment,
        gatewayType: setup.type,
        displayName: displayName.trim(),
        capabilities: setup.type === 'LEADREMIT_PAY' ? ['COLLECT_JS', 'TOKENIZED'] : [],
        active: activeOnCreate,
        platformDefault: activeOnCreate && !defaultProvider && defaultOnCreate,
      }),
      'Gateway configured.',
      setFormError,
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-page-title">Payment gateways</h1>
        <button
          type="button"
          onClick={() => void load()}
          disabled={busy || loading}
          className="tool-button hover:opacity-80"
        >
          Refresh
        </button>
      </div>

      {runtime && (
        <div className="surface p-6">
          <h2 className="text-section-title mb-1">Application payment environment</h2>
          <p className="text-[13px] text-[#666] mb-3">
            New payments use: <strong>{runtime.environment}</strong>. This applies to all tenants and subscription billing.
            Credentials, an active LeadremitPay provider and a system-owner subscription assignment must be configured first.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy || loading || !environment || environment === runtime.environment || !runtime.configuredEnvironments.includes(environment)}
              onClick={requestSwitchRuntime}
              className="h-[38px] rounded-[8px] bg-brand-blue px-4 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
            >
              {busy ? 'Working…' : `Use ${environment ? label(environment) : 'selected environment'} for new payments`}
            </button>
            {environment && !runtime.configuredEnvironments.includes(environment) && (
              <span className="text-[12px] text-amber-600">API credentials are incomplete for this environment.</span>
            )}
          </div>
        </div>
      )}

      {loadFailed ? (
        <LoadError message="Payment gateways could not be loaded." onRetry={() => void load()} />
      ) : loading && gateways.length === 0 ? (
        <ListSkeleton />
      ) : (
        <>
          <div className="surface flex flex-wrap items-end justify-between gap-4 p-6">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="gateway-environment" className="field-label">Environment</label>
              <select
                id="gateway-environment"
                value={environment}
                disabled={busy}
                onChange={(e) => setEnvironment(e.target.value)}
                className="field-control"
              >
                {!environment && <option value="">Select environment</option>}
                {ENVIRONMENTS.map((env) => <option key={env} value={env}>{label(env)}</option>)}
              </select>
            </div>
            <div className="text-[13px]">
              <div className="text-[#666]">Platform default</div>
              <strong>{defaultProvider?.displayName || 'Unassigned'}</strong>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {CATALOG.map((item) => {
              const provider = configured.find((g) => g.gatewayType === item.type);
              const available = item.type === 'LEADREMIT_PAY';
              return (
                <article key={item.type} className="surface flex flex-col gap-4 p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-card-title">{provider?.displayName || item.name}</h3>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-medium',
                        !provider ? 'bg-[#f2f2f2] text-[#666]' : provider.active ? 'bg-[#e7f7ee] text-[#34a853]' : 'bg-[#fde8e8] text-[#eb0000]',
                      )}
                    >
                      {!provider ? 'Not configured' : provider.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {!available && <p className="text-[12px] text-[#666]">The installed adapter does not process payments.</p>}
                  {provider ? (
                    <>
                      <div className="flex items-center justify-between text-[13px]">
                        <span>Accept payments</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={!!provider.active}
                          aria-label={`Enable ${provider.displayName || item.name} in ${environment}`}
                          disabled={busy || loading || (!available && !provider.active)}
                          onClick={() => handleToggleActive(provider)}
                          className={cn('relative h-6 w-11 rounded-full transition-colors disabled:opacity-50', provider.active ? 'bg-brand-blue' : 'bg-[#ccc]')}
                        >
                          <span className={cn('absolute top-0.5 size-5 rounded-full bg-white transition-all', provider.active ? 'left-[22px]' : 'left-0.5')} />
                        </button>
                      </div>
                      {provider.platformDefault ? (
                        <p className="text-[13px] font-medium text-brand-blue">Platform default</p>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || loading || !provider.active || !available}
                          onClick={() => setConfirming({ kind: 'default', gateway: provider })}
                          className="h-[38px] rounded-[8px] border border-[#ddd] text-[13px] font-medium disabled:opacity-50 hover:opacity-80"
                        >
                          Set as default
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || loading || !environment}
                      onClick={() => openSetup(item)}
                      className="h-[38px] rounded-[8px] border border-[#ddd] text-[13px] font-medium disabled:opacity-50 hover:opacity-80"
                    >
                      Configure {item.name}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}

      <Dialog.Root open={!!setup} onOpenChange={(open) => { if (!open && !busy) setSetup(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[520px] max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-[18px] font-bold">Configure {setup?.name}</Dialog.Title>
              <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
            </div>
            <Dialog.Description className="mt-2 text-[13px] text-[#666]">
              Environment: {environment}.{' '}
              {setup?.type === 'LEADREMIT_PAY'
                ? 'Confirm the API’s LeadremitPay settings for this environment before enabling Collect.js payments.'
                : 'This provider can be registered as inactive until a working adapter is installed.'}
            </Dialog.Description>
            <form onSubmit={handleCreate} className="mt-5 flex flex-col gap-4">
              {formError && <p role="alert" className="rounded-[8px] bg-[#fde8e8] px-3 py-2 text-[13px] text-[#eb0000]">{formError}</p>}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="gateway-display-name" className="field-label">Display Name</label>
                <input
                  id="gateway-display-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  maxLength={120}
                  className="field-control"
                />
              </div>
              {setup?.type === 'LEADREMIT_PAY' && (
                <>
                  <label className="flex items-center gap-2 text-[13px]">
                    <input type="checkbox" checked={activeOnCreate} onChange={(e) => setActiveOnCreate(e.target.checked)} className="size-4 accent-brand-blue" />
                    Enable hosted checkout
                  </label>
                  {activeOnCreate && !defaultProvider && (
                    <label className="flex items-center gap-2 text-[13px]">
                      <input type="checkbox" checked={defaultOnCreate} onChange={(e) => setDefaultOnCreate(e.target.checked)} className="size-4 accent-brand-blue" />
                      Use LeadremitPay as the platform default
                    </label>
                  )}
                </>
              )}
              <div className="flex items-center gap-3 pt-1">
                <button type="button" onClick={() => setSetup(null)} disabled={busy} className="text-[13px] text-brand-gray-500 hover:opacity-70">Cancel</button>
                <button type="submit" disabled={busy || !displayName.trim()} className="flex h-10 items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50">
                  {busy ? 'Saving…' : 'Save provider'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => { setChallenge(null); setSetup(null); void load(); }}
          onClose={() => setChallenge(null)}
        />
      )}
      <ConfirmModal
        open={confirming !== null}
        onOpenChange={(open) => { if (!open) setConfirming(null); }}
        title={confirming?.kind === 'environment' ? `Switch new payments to ${environment}?` : 'Make this the platform default?'}
        description={
          confirming?.kind === 'environment'
            ? 'Existing payments keep their original environment. Saved payment methods must match the selected environment.'
            : confirming?.kind === 'default'
              ? `${confirming.gateway.displayName || confirming.gateway.gatewayType} becomes the default for ${confirming.gateway.environment}.`
              : undefined
        }
        confirmLabel={confirming?.kind === 'environment' ? 'Switch' : 'Make default'}
        busy={busy}
        onConfirm={() => {
          const target = confirming;
          setConfirming(null);
          if (target?.kind === 'environment') handleSwitchRuntime();
          else if (target) handleSetDefault(target.gateway);
        }}
      />
    </div>
  );
}
