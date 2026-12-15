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
import { SectionHeading } from '@/components/shared/section-heading';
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
  'h-10 w-full rounded-[10px] border border-[#d9dce5] bg-white px-3 text-[14px] outline-none focus:border-brand-blue focus:ring-[3px] focus:ring-brand-blue/20';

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
                  'flex size-9 items-center justify-center rounded-full text-[14px] font-semibold',
                  done
                    ? 'bg-brand-blue text-white'
                    : current
                      ? 'bg-brand-blue text-white ring-4 ring-brand-blue/15'
                      : 'border border-brand-gray-300 text-brand-gray-500'
                )}
              >
                {done ? <Check className="size-4" strokeWidth={3} /> : s.n}
              </span>
              <div className="text-center">
                <p className="text-[13px] font-semibold">{s.title}</p>
                <p className="text-[12px] text-brand-gray-500">{s.sub}</p>
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <span className="mx-2 mt-4 h-px flex-1 bg-brand-gray-300" />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Field({
  label,
  hint,
  children,
  className,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('flex flex-col gap-1.5', className)}>
      <span className="text-[13px] font-medium text-[#333]">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-brand-gray-500">{hint}</span>}
    </label>
  );
}

/** One group of related fields in its own card. */
function FormSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[14px] border border-[#eee] bg-white p-5 sm:p-6">
      <SectionHeading>{title}</SectionHeading>
      {hint && <p className="mt-1 text-[13px] text-brand-gray-500">{hint}</p>}
      <div className="mt-5 grid grid-cols-1 items-start gap-x-5 gap-y-4 md:grid-cols-2">{children}</div>
    </section>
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
            'Two-factor authentication is required to provision tenants. Go to MFA & security to enable 2FA first.'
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
        <Button className="self-start" onClick={() => router.push(back)}>
          Back to tenants
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[860px]">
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

      <div className="mb-6 flex items-center gap-3">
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
          className="mt-8 flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            setAddressChecked(true);
            if (!addressError) setStep(2);
          }}
        >
          <FormSection title="Church" hint="How the church is named on the platform.">
            <Field label={<>Church name<Req /></>}>
              <Input placeholder="Enter church name" value={basic.churchName} onChange={set('churchName')} required />
            </Field>
            <Field label="Legal name (if different)">
              <Input maxLength={200} value={basic.legalName} onChange={set('legalName')} />
            </Field>
            <Field label="Short name (if different)">
              <Input maxLength={150} value={basic.shortName} onChange={set('shortName')} />
            </Field>
            <Field
              label="Workspace ID"
              hint="Made from the legal name. An ending may be added if it is already taken."
            >
              <Input className="bg-[#f6f7fa] text-brand-gray-500" value={slug} readOnly />
            </Field>
          </FormSection>

          <section className="rounded-[14px] border border-[#eee] bg-white p-5 sm:p-6">
            <SectionHeading>Web address</SectionHeading>
            <p className="mt-1 text-[13px] text-brand-gray-500">Where the church is reached. It cannot be left empty.</p>
            <div className="mt-5 flex max-w-[560px] flex-col gap-3">
              <div role="group" aria-label="Web address type" className="flex rounded-[10px] bg-[#f3f4f8] p-1 text-[13px]">
                {(['subdomain', 'custom'] as WebAddressType[]).map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    aria-pressed={basic.domainType === dt}
                    onClick={() => setBasic((b) => ({ ...b, domainType: dt }))}
                    className={cn(
                      'h-8 flex-1 rounded-[8px] px-3 transition-colors',
                      basic.domainType === dt
                        ? 'bg-white font-medium text-brand-blue shadow-sm'
                        : 'text-brand-gray-500 hover:text-[#333]'
                    )}
                  >
                    {dt === 'subdomain' ? 'Hosted subdomain' : 'Custom domain'}
                  </button>
                ))}
              </div>
              {basic.domainType === 'subdomain' ? (
                <div className="flex">
                  <Input
                    className="rounded-r-none"
                    placeholder="yourchurch"
                    aria-label="Subdomain"
                    aria-invalid={!!shownAddressError}
                    aria-describedby="web-address-help"
                    autoCapitalize="none"
                    value={basic.subdomainLabel}
                    onChange={set('subdomainLabel')}
                  />
                  <span className="flex h-10 items-center whitespace-nowrap rounded-r-[10px] border border-l-0 border-[#d9dce5] bg-[#f6f7fa] px-3 text-[13px] text-brand-gray-500">
                    .go-worship.com
                  </span>
                </div>
              ) : (
                <Input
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
                className={cn('text-[12px]', shownAddressError ? 'text-destructive' : 'text-brand-gray-500')}
              >
                {shownAddressError ??
                  (basic.domainType === 'subdomain'
                    ? 'The church is reached at this go-worship.com address.'
                    : 'The church’s own domain. You will be given the DNS records to add.')}
              </span>
            </div>
          </section>

          <FormSection title="Contact and region">
            <Field label={<>Church email<Req /></>}>
              <Input
                type="email"
                placeholder="Enter church email"
                value={basic.churchEmail}
                onChange={set('churchEmail')}
                required
              />
            </Field>
            <Field label="Phone number (optional)">
              <Input type="tel" placeholder="+1234567890" maxLength={30} value={basic.phone} onChange={set('phone')} />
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
            {reference.failed && (
              <LoadError
                className="md:col-span-2"
                message="The list of countries and currencies could not be loaded."
                onRetry={reference.reload}
              />
            )}
          </FormSection>

          <FormSection title="Primary administrator" hint="Receives the invitation to set up the church.">
            <Field label={<>Name<Req /></>}>
              <Input placeholder="Enter the administrator’s name" value={basic.adminName} onChange={set('adminName')} required />
            </Field>
            <Field label={<>Email<Req /></>}>
              <Input
                type="email"
                placeholder="admin@yourchurch.org"
                value={basic.adminEmail}
                onChange={set('adminEmail')}
                required
              />
            </Field>
          </FormSection>

          <div className="flex items-center justify-between gap-3">
            <Button type="button" variant="outline" onClick={() => router.push(back)}>
              Cancel
            </Button>
            <Button type="submit">Continue</Button>
          </div>
        </form>
      )}

      {/* ---------------- Step 2: Review & Confirm ---------------- */}
      {step === 2 && (
        <div className="mt-8 flex flex-col gap-5">
          <ReviewSection title="Church">
            <Review label="Church name" value={basic.churchName || '—'} />
            <Review label="Legal name" value={basic.legalName || basic.churchName || '—'} />
            <Review label="Short name" value={basic.shortName || basic.churchName.substring(0, 20) || '—'} />
            <Review label="Workspace ID" value={slug || '—'} />
          </ReviewSection>
          <ReviewSection title="Web address">
            <Review label="Web address" value={host} />
            <Review label="Address type" value={basic.domainType === 'subdomain' ? 'Hosted subdomain' : 'Custom domain'} />
          </ReviewSection>
          <ReviewSection title="Contact and region">
            <Review label="Church email" value={basic.churchEmail || '—'} />
            <Review label="Phone number" value={basic.phone.trim() || '—'} />
            <Review label="Country" value={countries.find((c) => c.code === basic.countryCode)?.name ?? basic.countryCode} />
            <Review label="Currency" value={basic.currency} />
          </ReviewSection>
          <ReviewSection title="Primary administrator">
            <Review label="Name" value={basic.adminName || '—'} />
            <Review label="Email" value={basic.adminEmail || '—'} />
          </ReviewSection>

          <p className="rounded-[14px] bg-[#f6f7fa] px-5 py-3 text-[13px] text-brand-gray-500">
            The new church starts on the free trial plan.
          </p>

          {enrollError && (
            <div className="rounded-[10px] border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-amber-700">
              {enrollError}
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <Button type="button" variant="outline" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button disabled={submitting} onClick={handleCreate}>
              {submitting ? 'Creating…' : 'Create tenant'}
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

function ReviewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[14px] border border-[#eee] bg-white p-5 sm:p-6">
      <SectionHeading>{title}</SectionHeading>
      <dl className="mt-4 grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">{children}</dl>
    </section>
  );
}

function Review({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-brand-gray-500">{label}</dt>
      <dd className="break-words text-[14px] font-medium text-[#333]">{value}</dd>
    </div>
  );
}
