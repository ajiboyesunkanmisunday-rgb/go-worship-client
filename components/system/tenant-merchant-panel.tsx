'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { FormAlert } from '@/components/ui/form-alert';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import {
  getSystemTenantTokenizationKey,
  getSystemTenantCredentialStatus,
  stageSystemTenantMerchantCredentials,
  saveSystemTenantTokenizationKey,
  updateSystemTenantMerchantAccount,
  type TenantTokenizationKeyStatus,
  type TenantCredentialStatus,
} from '@/lib/api/system';

const ENVIRONMENTS = ['LOCAL', 'SANDBOX', 'STAGING', 'PRODUCTION'] as const;

const MERCHANT_STATUS: Record<string, string> = {
  NOT_STARTED: 'Not started',
  IN_PROGRESS: 'Application in progress',
  PENDING_VERIFICATION: 'Under review',
  REQUIRES_ACTION: 'Action required',
  COMPLETED: 'Merchant approved',
  SUSPENDED: 'Giving paused',
};

const READINESS_ISSUE: Record<string, string> = {
  MERCHANT_REVIEW_REQUIRED: 'Merchant approval is still required.',
  ASSIGNMENT_INACTIVE: 'The tenant’s donation gateway assignment is inactive.',
  PROVIDER_INACTIVE: 'LeadremitPay is inactive for the current payment environment.',
  CHECKOUT_DISABLED: 'Customer checkout is disabled for this donation gateway.',
  PUBLIC_KEY_MISSING: 'The tenant’s Collect.js public key has not been configured.',
  MERCHANT_REFERENCE_MISMATCH: 'The public key’s merchant reference does not match the donation account.',
  PROCESSING_CREDENTIALS_MISSING:
    'Matching server-side payment and query credentials are not configured for this tenant and environment.',
};

const CREDENTIALS_SAVED = 'Merchant credentials saved. Review and approve the account to enable giving.';

/** After a step-up, the staging result arrives in the verification response. */
function stagedReference(outcome: unknown): string {
  const body = outcome as { privateSecretReference?: unknown; data?: { privateSecretReference?: unknown } } | undefined;
  const reference = body?.privateSecretReference ?? body?.data?.privateSecretReference;
  return typeof reference === 'string' ? reference : '';
}

const inputClass =
  'h-[38px] rounded-[6px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue';

export function TenantMerchantPanel({ tenantId }: { tenantId: string }) {
  const [environment, setEnvironment] = useState('');
  const [data, setData] = useState<TenantTokenizationKeyStatus | null>(null);
  const [diagnostic, setDiagnostic] = useState<TenantCredentialStatus | null>(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);
  const [merchantReference, setMerchantReference] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [queryKey, setQueryKey] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [publicKey, setPublicKey] = useState('');
  // Set while staging waits for verification; the public key still has to be saved afterwards.
  const [keyAwaitingStage, setKeyAwaitingStage] =
    useState<{ environment: string; publicKey: string; merchantReference: string } | null>(null);

  const clearSecrets = () => {
    setPrivateKey('');
    setQueryKey('');
    setWebhookSecret('');
    setPublicKey('');
  };

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    getSystemTenantTokenizationKey(tenantId, environment || undefined)
      .then((value) => {
        if (cancelled) return;
        setData(value);
        setMerchantReference(value.merchantReference ?? '');
        if (!environment) setEnvironment(value.environment);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load payment setup.');
      });
    return () => {
      cancelled = true;
    };
  }, [tenantId, environment, revision]);

  useEffect(() => {
    if (!environment) return;
    let cancelled = false;
    setDiagnostic(null);
    getSystemTenantCredentialStatus(tenantId, environment)
      .then((value) => {
        if (!cancelled) setDiagnostic(value);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [tenantId, environment, revision]);

  const reload = useCallback(() => setRevision((v) => v + 1), []);

  const run = async (action: () => Promise<unknown>, message: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (isStepUpChallenge(result)) {
        setChallenge(result);
        return;
      }
      clearSecrets();
      toast.success(message);
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save payment setup.');
    } finally {
      setBusy(false);
    }
  };

  const saveCredentials = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data) return;
    const key = {
      environment: data.environment,
      publicKey: publicKey.trim(),
      merchantReference: merchantReference.trim(),
    };
    void run(async () => {
      const staged = await stageSystemTenantMerchantCredentials(tenantId, {
        environment: key.environment,
        merchantReference: key.merchantReference,
        privateKey: privateKey.trim(),
        queryKey: queryKey.trim() || undefined,
        webhookSecret: webhookSecret.trim() || undefined,
      });
      if (isStepUpChallenge(staged)) {
        setKeyAwaitingStage(key);
        return staged;
      }
      return saveSystemTenantTokenizationKey(tenantId, {
        ...key,
        privateSecretReference: staged.privateSecretReference,
      });
    }, CREDENTIALS_SAVED);
  };

  const afterVerification = (outcome?: unknown) => {
    setChallenge(null);
    if (!keyAwaitingStage) {
      clearSecrets();
      reload();
      return;
    }
    setKeyAwaitingStage(null);
    const privateSecretReference = stagedReference(outcome);
    if (!privateSecretReference) {
      setError('Your identity was confirmed, but the public key was not saved, so online giving is not set up yet.');
      return;
    }
    void run(
      () => saveSystemTenantTokenizationKey(tenantId, { ...keyAwaitingStage, privateSecretReference }),
      CREDENTIALS_SAVED,
    );
  };

  const review = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(
      () =>
        updateSystemTenantMerchantAccount(tenantId, {
          status: form.get('status'),
          environment: data?.environment,
          reason: String(form.get('reason') ?? '').trim(),
        }),
      'Merchant review saved.'
    );
  };

  return (
    <div className="rounded-[14px] border border-[#eee] p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <SectionHeading>Payment setup</SectionHeading>
          <p className="text-[12px] text-brand-gray-500">LeadremitPay merchant review and Collect.js configuration.</p>
        </div>
        {data && (
          <span className="rounded-full bg-[#eef2fb] px-3 py-1 text-[12px] font-medium text-brand-blue">
            {MERCHANT_STATUS[data.status] ?? data.status}
          </span>
        )}
      </div>

      <label className="flex max-w-[260px] flex-col gap-1 text-[12px] text-brand-gray-500">
        Configuration environment
        <select
          value={environment}
          disabled={busy}
          onChange={(e) => {
            clearSecrets();
            setEnvironment(e.target.value);
          }}
          className={inputClass}
        >
          {!environment && <option value="">Loading…</option>}
          {ENVIRONMENTS.map((value) => (
            <option key={value} value={value}>{value}</option>
          ))}
        </select>
      </label>

      {diagnostic && (
        <p className="mt-3 text-[12px] text-brand-gray-500">
          Credential check: {diagnostic.status.replaceAll('_', ' ').toLowerCase()}. Configured environment:{' '}
          {diagnostic.selectedEnvironment}. New-payment environment: {diagnostic.activeEnvironment}.
        </p>
      )}

      {error && <div className="mt-3"><FormAlert variant="error">{error}</FormAlert></div>}
      {!data && !error && <p className="mt-3 text-[13px] text-brand-gray-400">Loading payment setup…</p>}
      {!data && error && (
        <Button size="sm" variant="outline" className="mt-3" onClick={reload}>Retry</Button>
      )}

      {data && (
        <>
          {typeof data.donationsEnabled === 'boolean' && (
            <p className="mt-4 text-[13px]">
              Donation collection:{' '}
              <span className={data.donationsEnabled ? 'font-medium text-[#22a45d]' : 'font-medium text-brand-gray-500'}>
                {data.donationsEnabled ? 'Active' : 'Inactive'}
              </span>
            </p>
          )}
          {!!data.readinessIssues?.length && (
            <ul className="mt-3 list-disc pl-5 text-[12px] text-[#ff8d28]">
              {data.readinessIssues.map((issue) => (
                <li key={issue}>{READINESS_ISSUE[issue] ?? 'Payment configuration is incomplete.'}</li>
              ))}
            </ul>
          )}
          <div className="mt-4 grid gap-3 text-[13px] sm:grid-cols-2">
            {[
              { label: 'Environment', value: data.environment },
              { label: 'Merchant reference', value: data.merchantReference || 'Awaiting assignment' },
              { label: 'Private credential reference', value: data.privateSecretReference || 'Not configured' },
              { label: 'Collect.js key', value: data.configured ? 'Configured' : 'Pending configuration' },
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-col gap-0.5">
                <span className="text-[11px] text-brand-gray-500">{label}</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </div>

          <form className="mt-6 flex flex-col gap-3 border-t border-[#f2f2f2] pt-5" onSubmit={saveCredentials}>
            <h3 className="text-[15px] font-semibold">Configure tenant merchant account</h3>
            <p className="text-[12px] text-brand-gray-500">
              Use this tenant’s own LeadremitPay merchant credentials for the selected environment. Private keys are
              encrypted and never displayed after saving.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-[12px] text-brand-gray-500">
                Merchant gateway reference ID
                <input
                  className={inputClass}
                  value={merchantReference}
                  onChange={(e) => setMerchantReference(e.target.value)}
                  required
                  maxLength={128}
                  pattern="[A-Za-z0-9_\-]+"
                  disabled={busy}
                />
              </label>
              <label className="flex flex-col gap-1 text-[12px] text-brand-gray-500">
                Collect.js public tokenization key
                <input
                  className={inputClass}
                  value={publicKey}
                  onChange={(e) => setPublicKey(e.target.value)}
                  required
                  maxLength={255}
                  pattern="[A-Za-z0-9_\-]+"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={busy}
                />
              </label>
              <label className="flex flex-col gap-1 text-[12px] text-brand-gray-500">
                Private API key
                <input
                  className={inputClass}
                  type="password"
                  value={privateKey}
                  onChange={(e) => setPrivateKey(e.target.value)}
                  required
                  maxLength={1024}
                  autoComplete="new-password"
                  spellCheck={false}
                  disabled={busy}
                />
              </label>
              <label className="flex flex-col gap-1 text-[12px] text-brand-gray-500">
                Query API key (optional)
                <input
                  className={inputClass}
                  type="password"
                  value={queryKey}
                  onChange={(e) => setQueryKey(e.target.value)}
                  maxLength={1024}
                  autoComplete="new-password"
                  spellCheck={false}
                  disabled={busy}
                />
              </label>
              <label className="flex flex-col gap-1 text-[12px] text-brand-gray-500">
                Webhook signing secret (if enabled)
                <input
                  className={inputClass}
                  type="password"
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  maxLength={1024}
                  autoComplete="new-password"
                  spellCheck={false}
                  disabled={busy}
                />
              </label>
            </div>
            <div>
              <Button type="submit" size="sm" disabled={busy}>
                {busy ? 'Saving…' : data.configured ? 'Replace merchant credentials' : 'Save merchant credentials'}
              </Button>
            </div>
          </form>

          <form
            className="mt-6 flex flex-col gap-3 border-t border-[#f2f2f2] pt-5"
            onSubmit={review}
            key={`${revision}-${environment}`}
          >
            <h3 className="text-[15px] font-semibold">Review merchant application</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-[12px] text-brand-gray-500">
                Decision
                <select name="status" required defaultValue="" className={inputClass} disabled={busy}>
                  <option value="" disabled>Select a decision</option>
                  <option value="REQUIRES_ACTION">Request information</option>
                  <option value="COMPLETED">Approve merchant</option>
                  <option value="SUSPENDED">Pause giving</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[12px] text-brand-gray-500">
                Review reason
                <textarea
                  name="reason"
                  required
                  maxLength={500}
                  disabled={busy}
                  className="min-h-[38px] rounded-[6px] border border-[#ddd] px-3 py-2 text-[13px] outline-none focus:border-brand-blue"
                />
              </label>
            </div>
            <div>
              <Button type="submit" size="sm" variant="outline" disabled={busy}>Save review decision</Button>
            </div>
          </form>
        </>
      )}

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={afterVerification}
          onClose={() => {
            setChallenge(null);
            setKeyAwaitingStage(null);
          }}
        />
      )}
    </div>
  );
}
