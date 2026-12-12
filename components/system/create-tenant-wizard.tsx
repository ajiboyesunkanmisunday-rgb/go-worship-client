'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ResultModal } from '@/components/system/result-modal';
import { StepUpMfaDialog, isStepUpChallenge } from '@/components/shared/step-up-mfa-dialog';
import type { StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { getAllSystemTenants, provisionTenant } from '@/lib/api/system';
import { getPublicCountries, getPublicCurrencies } from '@/lib/api/public';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { DnsRecordsTable } from '@/components/shared/dns-records-table';
import { provisionedDnsRecords } from '@/lib/dns-records';
import type { CustomDomainDnsRecord } from '@/lib/api/tenant';
import { ApiError } from '@/lib/api/client';
import { workspaceSlug } from '@/lib/workspace-slug';
import { webAddressError, webAddressHost, type WebAddressType } from '@/lib/web-address';
import { provisionOutcome } from '@/lib/provision-outcome';

/**
 * "Create New Tenant" — the wizard from the System board (778:38441, "Add
 * Tenants" row): Basic Info → Review & Confirm, then a result modal. Full-page
 * inside the System portal shell. The design's plan step is left out because
 * provisioning does not accept a plan.
 *
 * Each church needs a web address: a go-worship.com subdomain or its own domain,
 * sent as `subDomain` or `customDomain`. The API accepts a church with neither,
 * so the form is what requires one.
 */

type Basic = {
  churchName: string;
  legalName: string;
  shortName: string;
  domainType: WebAddressType;
  subdomainLabel: string;
  customDomain: string;
  churchEmail: string;
  phone: string;
  adminName: string;
  adminEmail: string;
  countryCode: string;
  currency: string;
};

const STEPS = [
  { n: 1, title: 'Basic Info', sub: 'Church details' },
  { n: 2, title: 'Review', sub: 'Confirm details' },
] as const;

const SELECT_CLASS =
  'h-[48px] rounded-[8px] border border-[#e5e7eb] bg-white px-3 text-[14px] outline-none focus:border-brand-blue';

const loadReference = () => Promise.all([getPublicCountries(), getPublicCurrencies()]);

function Stepper({ step }: { step: number }) {
  return (
    <div className="flex items-start">
      {STEPS.map((s, i) => {
        const done = step > s.n;
        const current = step === s.n;
        return (
          <div key={s.n} className="flex flex-1 items-start last:flex-none">
            <div className="flex flex-col items-center gap-2">
              <span
                className={cn(
                  'flex size-11 items-center justify-center rounded-full text-[15px] font-semibold',
                  done || current
                    ? 'bg-brand-blue text-white'
                    : 'border border-brand-gray-300 text-brand-gray-500'
                )}
              >
                {done || current ? (
                  <Check className="size-5" strokeWidth={3} />
                ) : (
                  s.n
                )}
              </span>
              <div className="text-center">
                <p className="text-[14px] font-bold">{s.title}</p>
                <p className="text-[12px] text-brand-gray-500">{s.sub}</p>
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <span className="mx-2 mt-5 h-px flex-1 bg-brand-gray-300" />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-[#333]">{label}</span>
      {children}
    </label>
  );
}

function Req() {
  return <span className="text-destructive">*</span>;
}

export function CreateTenantWizard() {
  const router = useRouter();
  const back = '/system/tenants';

  const reference = useLoad(loadReference);
  const [countries, currencies] = reference.data ?? [[], []];
  // Only used to report a taken address early; without it the server decides.
  const churches = useLoad(getAllSystemTenants).data ?? [];
  const [addressChecked, setAddressChecked] = useState(false);
  const [step, setStep] = useState(1);
  const [basic, setBasic] = useState<Basic>({
    churchName: '',
    legalName: '',
    shortName: '',
    domainType: 'subdomain',
    subdomainLabel: '',
    customDomain: '',
    churchEmail: '',
    phone: '',
    adminName: '',
    adminEmail: '',
    countryCode: '',
    currency: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<'success' | null>(null);
  const [dnsRecords, setDnsRecords] = useState<CustomDomainDnsRecord[]>([]);
  const [outcome, setOutcome] = useState<string[]>([]);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const set = (k: keyof Basic) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setBasic((b) => ({ ...b, [k]: e.target.value }));

  const selectCountry = (countryCode: string) => {
    const usual = countries.find((c) => c.code === countryCode)?.currencyCode;
    setBasic((b) => ({
      ...b,
      countryCode,
      currency: currencies.some((c) => c.code === usual) ? usual! : b.currency,
    }));
  };

  const domain = (basic.domainType === 'subdomain' ? basic.subdomainLabel : basic.customDomain).trim().toLowerCase();
  const host = webAddressHost(basic.domainType, domain);
  const addressError = webAddressError(basic.domainType, domain, churches);
  const shownAddressError = addressChecked ? addressError : null;
  const slug = workspaceSlug(basic.legalName.trim() || basic.churchName);

  const created = (response: unknown) => {
    setOutcome(provisionOutcome(response, basic.adminEmail));
    setDnsRecords(provisionedDnsRecords(response));
    setResult('success');
  };

  const handleCreate = async () => {
    if (addressError) {
      setAddressChecked(true);
      setStep(1);
      return;
    }
    setEnrollError(null);
    setSubmitting(true);
    try {
      const data = await provisionTenant({
        tenant: {
          name: basic.churchName,
          legalName: basic.legalName.trim() || basic.churchName,
          shortName: basic.shortName.trim() || basic.churchName.substring(0, 20),
          billingEmail: basic.churchEmail,
          subDomain: basic.domainType === 'subdomain' ? domain : undefined,
          customDomain: basic.domainType === 'custom' ? domain : undefined,
          countryCode: basic.countryCode,
          currency: basic.currency,
        },
        adminEmail: basic.adminEmail,
        adminDisplayName: basic.adminName,
        phone: basic.phone.trim() || undefined,
      });

      if (isStepUpChallenge(data)) {
        setChallenge(data);
      } else {
        created(data);
      }
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        const code = (e.body as Record<string, unknown>)?.code;
        if (code === 'MFA_ENROLLMENT_REQUIRED') {
          setEnrollError(
            'Two-factor authentication is required to provision tenants. Go to Settings → Security to enable 2FA first.'
          );
          return;
        }
      }
      toast.error(e instanceof Error ? e.message : 'Failed to create tenant');
    } finally {
      setSubmitting(false);
    }
  };

  if (result === 'success' && dnsRecords.length > 0) {
    return (
      <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4 rounded-[14px] bg-white p-6">
        <h1 className="text-[22px] font-bold">Tenant created</h1>
        <p className="text-[14px] text-brand-gray-500">
          Send these DNS records to {basic.adminName}. {basic.customDomain} starts working once they are added at its
          DNS provider and verified under Custom domain in the church portal.
        </p>
        {outcome.length > 0 && <p className="text-[14px]">{outcome.join(' ')}</p>}
        <DnsRecordsTable records={dnsRecords} />
        <Button size="lg" className="h-[48px] w-full max-w-[280px] self-center" onClick={() => router.push(back)}>
          Back to tenants
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1160px]">
      {/* Step-up MFA dialog — rendered outside the normal flow (fixed overlay) */}
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={(outcome) => {
            setChallenge(null);
            created(outcome);
          }}
          onClose={() => setChallenge(null)}
        />
      )}

      <div className="mb-8 flex items-center gap-3">
        <button
          type="button"
          onClick={() => (step > 1 ? setStep(step - 1) : router.push(back))}
          aria-label="Go back"
          className="text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>
        <div>
          <h1 className="text-[26px] font-bold">Create New Tenant</h1>
          <p className="text-[14px] text-brand-gray-500">
            Set up a new church on the platform
          </p>
        </div>
      </div>

      <Stepper step={step} />

      {/* ---------------- Step 1: Basic Info ---------------- */}
      {step === 1 && (
        <form
          className="mt-10 rounded-[14px] bg-[#f7f9fc] p-6"
          onSubmit={(e) => {
            e.preventDefault();
            setAddressChecked(true);
            if (!addressError) setStep(2);
          }}
        >
          <h2 className="text-[18px] font-bold">Basic Information</h2>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field label={<>Church Name<Req /></>}>
              <Input
                className="h-[48px] bg-white"
                placeholder="Enter church name"
                value={basic.churchName}
                onChange={set('churchName')}
                required
              />
            </Field>

            <Field label="Legal name (if different)">
              <Input className="h-[48px] bg-white" maxLength={200} value={basic.legalName} onChange={set('legalName')} />
            </Field>

            <Field label="Short name (if different)">
              <Input className="h-[48px] bg-white" maxLength={150} value={basic.shortName} onChange={set('shortName')} />
            </Field>

            <Field label="Workspace ID">
              <Input className="h-[48px] bg-[#f2f2f2] text-brand-gray-500" value={slug} readOnly aria-describedby="workspace-id-help" />
              <span id="workspace-id-help" className="text-[11px] text-brand-gray-500">
                Made from the legal name. An ending may be added if it is already taken.
              </span>
            </Field>

            {/* Domain toggle + conditional input */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-[#333]">
                Web address<Req />
              </span>
              <div className="flex rounded-[8px] bg-white border border-[#e5e7eb] p-0.5 text-[12px]">
                {(['subdomain', 'custom'] as WebAddressType[]).map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    aria-pressed={basic.domainType === dt}
                    onClick={() => setBasic((b) => ({ ...b, domainType: dt }))}
                    className={cn(
                      'flex-1 rounded-[6px] px-3 py-1.5 transition-colors',
                      basic.domainType === dt
                        ? 'bg-brand-blue text-white font-medium'
                        : 'text-brand-gray-500'
                    )}
                  >
                    {dt === 'subdomain' ? 'Hosted subdomain' : 'Custom domain'}
                  </button>
                ))}
              </div>
              {basic.domainType === 'subdomain' ? (
                <div className="flex flex-col sm:flex-row">
                  <Input
                    className="h-[48px] bg-white rounded-b-none sm:rounded-r-none sm:rounded-bl-[5.87px]"
                    placeholder="yourchurch"
                    aria-label="Subdomain"
                    aria-invalid={!!shownAddressError}
                    aria-describedby="web-address-help"
                    autoCapitalize="none"
                    value={basic.subdomainLabel}
                    onChange={set('subdomainLabel')}
                  />
                  <span className="flex h-[32px] items-center whitespace-nowrap rounded-b-[8px] border border-t-0 border-[#e5e7eb] bg-[#f7f9fc] px-3 text-[13px] text-brand-gray-500 sm:h-[48px] sm:rounded-bl-none sm:rounded-tr-[8px] sm:border-l-0 sm:border-t">
                    .go-worship.com
                  </span>
                </div>
              ) : (
                <Input
                  className="h-[48px] bg-white"
                  placeholder="worship.yourchurch.org"
                  aria-label="Custom domain"
                  aria-invalid={!!shownAddressError}
                  aria-describedby="web-address-help"
                  autoCapitalize="none"
                  value={basic.customDomain}
                  onChange={set('customDomain')}
                />
              )}
              <span
                id="web-address-help"
                role={shownAddressError ? 'alert' : undefined}
                className={cn('text-[11px]', shownAddressError ? 'text-destructive' : 'text-brand-gray-500')}
              >
                {shownAddressError ??
                  (basic.domainType === 'subdomain'
                    ? 'The church is reached at this go-worship.com address.'
                    : 'The church’s own domain. You will be given the DNS records to add.')}
              </span>
            </div>

            <Field label={<>Church Email<Req /></>}>
              <Input
                type="email"
                className="h-[48px] bg-white"
                placeholder="Enter church email here"
                value={basic.churchEmail}
                onChange={set('churchEmail')}
                required
              />
            </Field>
            <Field label="Phone Number (optional)">
              <Input
                type="tel"
                className="h-[48px] bg-white"
                placeholder="+1234567890"
                maxLength={30}
                value={basic.phone}
                onChange={set('phone')}
              />
            </Field>
            <Field label={<>Country<Req /></>}>
              <select
                className={SELECT_CLASS}
                value={basic.countryCode}
                onChange={(e) => selectCountry(e.target.value)}
                required
              >
                <option value="" disabled>{reference.loading ? 'Loading countries…' : 'Select a country'}</option>
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label={<>Currency<Req /></>}>
              <select
                className={SELECT_CLASS}
                value={basic.currency}
                onChange={(e) => setBasic((b) => ({ ...b, currency: e.target.value }))}
                required
              >
                <option value="" disabled>{reference.loading ? 'Loading currencies…' : 'Select a currency'}</option>
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
                ))}
              </select>
            </Field>
            <Field label={<>Primary Admin Name<Req /></>}>
              <Input
                className="h-[48px] bg-white"
                placeholder="Enter Primary Admin Name"
                value={basic.adminName}
                onChange={set('adminName')}
                required
              />
            </Field>
            <Field label={<>Primary Admin Email<Req /></>}>
              <Input
                type="email"
                className="h-[48px] bg-white"
                placeholder="admin@yourchurch.org"
                value={basic.adminEmail}
                onChange={set('adminEmail')}
                required
              />
            </Field>
          </div>
          {reference.failed && (
            <LoadError
              className="mt-5"
              message="The list of countries and currencies could not be loaded."
              onRetry={reference.reload}
            />
          )}
          <div className="mt-8 flex justify-center">
            <Button size="lg" type="submit" className="h-[48px] w-[280px]">
              Continue
            </Button>
          </div>
        </form>
      )}

      {/* ---------------- Step 2: Review & Confirm ---------------- */}
      {step === 2 && (
        <div className="mt-10">
          <h2 className="text-[18px] font-bold text-brand-blue">
            Review &amp; Confirm
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-3">
            <Review label="Church name" value={basic.churchName || '—'} />
            <Review label="Legal name" value={basic.legalName || basic.churchName || '—'} />
            <Review label="Short name" value={basic.shortName || basic.churchName.substring(0, 20) || '—'} />
            <Review label="Workspace ID" value={slug || '—'} />
            <Review label="Web address" value={host} />
            <Review label="Address type" value={basic.domainType === 'subdomain' ? 'Hosted subdomain' : 'Custom domain'} />
            <Review label="Church Email" value={basic.churchEmail || '—'} />
            <Review label="Phone number" value={basic.phone.trim() || '—'} />
            <Review label="Country" value={countries.find((c) => c.code === basic.countryCode)?.name ?? basic.countryCode} />
            <Review label="Currency" value={basic.currency} />
            <Review label="Primary Admin" value={basic.adminName || '—'} />
            <Review label="Primary Admin email" value={basic.adminEmail || '—'} />
          </div>

          <p className="mt-8 rounded-[14px] bg-[#f7f9fc] px-6 py-4 text-[13px] text-brand-gray-500">
            The new church starts on the free trial plan.
          </p>

          {enrollError && (
            <div className="mt-6 rounded-[10px] border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-amber-700">
              {enrollError}
            </div>
          )}

          <div className="mt-8 flex justify-center">
            <Button
              size="lg"
              className="h-[48px] w-[280px]"
              disabled={submitting}
              onClick={handleCreate}
            >
              {submitting ? 'Creating…' : 'Create Tenant'}
            </Button>
          </div>
        </div>
      )}

      <ResultModal
        variant="success"
        open={result === 'success'}
        onOpenChange={(v) => !v && router.push(back)}
        message={['Your tenant was successfully created on the platform.', ...outcome].join(' ')}
        actionLabel="Back to tenants"
        onAction={() => router.push(back)}
      />
    </div>
  );
}

function Review({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f0f3f9]">
        <Check className="size-4 text-brand-gray-500" />
      </span>
      <div>
        <p className="text-[12px] text-brand-gray-500">{label}</p>
        <p className="text-[14px] font-medium text-[#333]">{value}</p>
      </div>
    </div>
  );
}
