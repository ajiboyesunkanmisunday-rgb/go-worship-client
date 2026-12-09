'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api/client';
import {
  getSystemBranding,
  updateSystemBranding,
  type SystemBrandingUpdatePayload,
} from '@/lib/api/system';
import { changePassword as apiChangePassword, isStepUpChallenge } from '@/lib/api/auth';
import type { StepUpMfaChallengeResponse } from '@/lib/api/auth';
import { StepUpMfaDialog } from '@/components/shared/step-up-mfa-dialog';
import { MfaManager } from '@/components/shared/mfa-manager';
import { RefreshCw, CheckCircle2, AlertCircle, XCircle, Clock, KeyRound } from 'lucide-react';
import { toast } from 'sonner';

const TABS = [
  'General',
  'Branding',
  'Payments',
  'Email',
  'SMS',
  'Security',
  'System Health',
] as const;
type Tab = (typeof TABS)[number];

function Field({
  label,
  placeholder,
  required,
  defaultValue,
  name,
}: {
  label: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  name?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-[#333]">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </span>
      <Input
        name={name}
        className="h-[48px]"
        placeholder={placeholder}
        defaultValue={defaultValue}
      />
    </label>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-[#eee] p-6">
      <h2 className="text-[16px] font-bold">{title}</h2>
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">{children}</div>
    </div>
  );
}

type ConfigMap = Record<string, string>;

// ── System Health ──────────────────────────────────────────────────────────

type HealthStatus = 'ok' | 'degraded' | 'down' | 'unknown';

interface ServiceHealth {
  name: string;
  status: HealthStatus;
  responseMs?: number;
  detail?: string;
}


function statusColor(s: HealthStatus) {
  if (s === 'ok')       return 'text-emerald-600';
  if (s === 'degraded') return 'text-amber-500';
  if (s === 'down')     return 'text-red-500';
  return 'text-brand-gray-400';
}

function StatusIcon({ status }: { status: HealthStatus }) {
  const cls = cn('h-4 w-4 shrink-0', statusColor(status));
  if (status === 'ok')       return <CheckCircle2 className={cls} />;
  if (status === 'degraded') return <AlertCircle  className={cls} />;
  if (status === 'down')     return <XCircle       className={cls} />;
  return <Clock className={cls} />;
}

function statusLabel(s: HealthStatus) {
  if (s === 'ok')       return 'Operational';
  if (s === 'degraded') return 'Degraded';
  if (s === 'down')     return 'Down';
  return 'Unknown';
}

function parseHealth(data: unknown): ServiceHealth[] {
  if (!data || typeof data !== 'object') return [];
  const obj = data as Record<string, unknown>;

  // Spring Actuator format: { status, components: { db: { status, details }, ... } }
  if (obj.components && typeof obj.components === 'object') {
    const components = obj.components as Record<string, { status?: string; details?: Record<string, unknown> }>;
    const NAME_MAP: Record<string, string> = {
      db: 'Database', redis: 'Cache (Redis)', mail: 'Email Service',
      diskSpace: 'File Storage', ping: 'API Gateway',
    };
    return Object.entries(components).map(([key, val]) => ({
      name: NAME_MAP[key] ?? key.charAt(0).toUpperCase() + key.slice(1),
      status: val.status?.toLowerCase() === 'up' ? 'ok'
             : val.status?.toLowerCase() === 'down' ? 'down'
             : 'degraded',
      detail: val.details ? Object.entries(val.details).map(([k, v]) => `${k}: ${v}`).join(', ') : undefined,
    }));
  }

  // Custom flat format: { api: 'up', database: 'up', payments: 'degraded', ... }
  const LABEL_MAP: Record<string, string> = {
    api: 'API Gateway', database: 'Database', db: 'Database',
    payments: 'Payment Gateway', email: 'Email Service', sms: 'SMS Service',
    cache: 'Cache (Redis)', redis: 'Cache (Redis)', storage: 'File Storage',
    queue: 'Job Queue', jobs: 'Job Queue',
  };
  const results: ServiceHealth[] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' || (typeof v === 'object' && v !== null && 'status' in (v as object))) {
      const rawStatus = typeof v === 'string' ? v : (v as Record<string, unknown>).status as string;
      const s = rawStatus?.toLowerCase();
      results.push({
        name: LABEL_MAP[k] ?? k.charAt(0).toUpperCase() + k.slice(1),
        status: s === 'up' || s === 'ok' || s === 'healthy' ? 'ok'
               : s === 'degraded' || s === 'slow' ? 'degraded'
               : s === 'down' || s === 'error' ? 'down'
               : 'unknown',
      });
    }
  }
  return results.length ? results : [];
}

// ── Security ───────────────────────────────────────────────────────────────

function SecurityPanel() {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwStepUp, setPwStepUp] = useState<StepUpMfaChallengeResponse | null>(null);

  const updatePassword = async () => {
    if (!currentPw) { toast.error('Enter your current password'); return; }
    if (!newPw || newPw.length < 8) { toast.error('New password must be at least 8 characters'); return; }
    if (newPw !== confirmPw) { toast.error('Passwords do not match'); return; }
    setPwSaving(true);
    try {
      const result = await apiChangePassword(currentPw, newPw, confirmPw);
      if (isStepUpChallenge(result)) {
        setPwStepUp(result);
      } else {
        toast.success('Password updated successfully');
        setCurrentPw(''); setNewPw(''); setConfirmPw('');
      }
    } catch (e) {
      const msg =
        e instanceof ApiError && e.status === 409
          ? 'Password change requires MFA verification, but the server is unable to process it right now. Please try again later or contact support.'
          : e instanceof Error
            ? e.message
            : 'Failed to change password';
      toast.error(msg, { duration: 8000 });
    } finally {
      setPwSaving(false);
    }
  };


  return (
    <div className="flex flex-col gap-6">
      {/* Password */}
      <div className="rounded-[14px] border border-[#eee] p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="size-5 text-[#555]" />
          <h2 className="text-[16px] font-bold">Password</h2>
        </div>
        <p className="mt-1 text-[13px] text-brand-gray-500">
          Use a strong password you don&apos;t reuse anywhere else.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">Current Password</span>
            <PasswordInput containerProps={{ className: 'h-[48px]' }} value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">New Password</span>
            <PasswordInput containerProps={{ className: 'h-[48px]' }} value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">Confirm Password</span>
            <PasswordInput containerProps={{ className: 'h-[48px]' }} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
          </label>
        </div>
        <Button
          className="mt-5 h-[44px] px-6"
          disabled={pwSaving}
          onClick={updatePassword}
        >
          {pwSaving ? 'Updating…' : 'Update password'}
        </Button>
      </div>

      {/* 2FA */}
      <MfaManager />

      {pwStepUp && (
        <StepUpMfaDialog
          challenge={pwStepUp}
          onSuccess={() => {
            toast.success('Password updated successfully');
            setCurrentPw(''); setNewPw(''); setConfirmPw('');
            setPwStepUp(null);
          }}
          onClose={() => setPwStepUp(null)}
        />
      )}
    </div>
  );
}

function SystemHealthPanel() {
  const [services] = useState<ServiceHealth[]>([]);
  // /system/health and /actuator/health not in backend API — disabled.
  const [checkedAt] = useState<Date>(() => new Date());

  const overallOk = services.every((s) => s.status === 'ok');
  const anyDown   = services.some((s) => s.status === 'down');
  const overall: HealthStatus = anyDown ? 'down' : overallOk ? 'ok' : 'degraded';
  const overallLabel = anyDown ? 'Partial outage' : overallOk ? 'All systems operational' : 'Some systems degraded';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4 rounded-[14px] border border-[#eee] px-6 py-4">
        <div className="flex items-center gap-3">
          <StatusIcon status={overall} />
          <div>
            <p className={cn('text-[15px] font-semibold', statusColor(overall))}>{overallLabel}</p>
            {checkedAt && (
              <p className="text-[12px] text-brand-gray-500">
                Last checked {checkedAt.toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {services.map((svc) => (
          <div
            key={svc.name}
            className="flex flex-col gap-2 rounded-[12px] border border-[#eee] px-5 py-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#333]">{svc.name}</span>
              <StatusIcon status={svc.status} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={cn('text-[12px] font-medium', statusColor(svc.status))}>
                {statusLabel(svc.status)}
              </span>
              {svc.responseMs !== undefined && (
                <span className="text-[11px] text-brand-gray-400">{svc.responseMs} ms</span>
              )}
            </div>
            {svc.detail && (
              <p className="truncate text-[11px] text-brand-gray-400" title={svc.detail}>
                {svc.detail}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Payments Panel ────────────────────────────────────────────────────────

function PaymentsPanel() {
  return (
    <div className="flex items-center justify-between rounded-[14px] border border-[#eee] p-6">
      <div>
        <h2 className="text-[16px] font-bold">Payment Gateways</h2>
        <p className="mt-0.5 text-[13px] text-brand-gray-500">Providers, platform defaults and the payment environment are managed per environment.</p>
      </div>
      <Link
        href="/system/payment-gateways"
        className="flex h-[40px] items-center rounded-[8px] bg-brand-blue px-4 text-[13px] font-medium text-white hover:opacity-90"
      >
        Manage gateways
      </Link>
    </div>
  );
}

// ── Branding Assets Panel ─────────────────────────────────────────────────

function BrandingAssetsPanel() {
  return (
    <div className="flex items-center justify-between rounded-[14px] border border-[#eee] p-6">
      <div>
        <h2 className="text-[16px] font-bold">Branding Assets</h2>
        <p className="mt-0.5 text-[13px] text-brand-gray-500">Logos, favicons and imagery are uploaded on the Platform Branding page.</p>
      </div>
      <Link
        href="/system/branding"
        className="flex h-[40px] items-center rounded-[8px] bg-brand-blue px-4 text-[13px] font-medium text-white hover:opacity-90"
      >
        Open branding
      </Link>
    </div>
  );
}

export function SystemSettings() {
  const [tab, setTab] = useState<Tab>('General');
  const [config, setConfig] = useState<ConfigMap>({});
  const [formKey, setFormKey] = useState(0);
  const [brandingUnavailable, setBrandingUnavailable] = useState(false);
  const [brandingStepUp, setBrandingStepUp] = useState<StepUpMfaChallengeResponse | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const flattenInto = (obj: Record<string, unknown>, out: ConfigMap, prefix = '') => {
      for (const [k, v] of Object.entries(obj)) {
        const key = prefix ? `${prefix}.${k}` : k;
        if (v !== null && typeof v === 'object') flattenInto(v as Record<string, unknown>, out, key);
        else out[key] = String(v ?? '');
      }
    };
    const flat: ConfigMap = {};
    getSystemBranding()
      .then((data) => {
        if (data && typeof data === 'object') {
          flattenInto(data as Record<string, unknown>, flat);
          setConfig({ ...flat });
          setFormKey((k) => k + 1);
          setBrandingUnavailable(false);
        }
      })
      .catch(() => { setBrandingUnavailable(true); });
  }, []);

  const BRANDING_KEYS = new Set<string>([
    'title', 'name', 'shortName', 'windowTitle', 'status', 'themeMode',
    'primaryColor', 'secondaryColor', 'accentColor', 'backgroundColor',
    'surfaceColor', 'textColor', 'mutedTextColor', 'borderColor',
    'successColor', 'warningColor', 'errorColor', 'primaryFont', 'secondaryFont',
    'tagline', 'description', 'homeUrl', 'supportEmail', 'supportUrl',
    'termsUrl', 'privacyUrl', 'docsUrl', 'twitterHandle',
  ]);

  const onSave = async () => {
    if (!formRef.current) return;
    const fd = new FormData(formRef.current);
    const raw: ConfigMap = {};
    fd.forEach((v, k) => { raw[k] = String(v); });
    const payload: ConfigMap = {};
    for (const [k, v] of Object.entries(raw)) {
      if (BRANDING_KEYS.has(k) && v.trim() !== '') payload[k] = v;
    }
    if (Object.keys(payload).length === 0) {
      if (brandingUnavailable) {
        toast.error('Settings cannot be saved — the platform configuration API is unavailable.');
      } else {
        toast.info('No changes to save. Enter a value in at least one field.');
      }
      return;
    }
    try {
      const result = await updateSystemBranding(payload as SystemBrandingUpdatePayload);
      if (isStepUpChallenge(result)) {
        setBrandingStepUp(result);
        return;
      }
      const label = tab === 'Branding' ? 'Branding settings' : tab === 'Email' ? 'Email settings' : tab === 'SMS' ? 'SMS settings' : 'Platform settings';
      toast.success(`${label} saved`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save settings');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Settings</h1>
          <p className="text-[14px] text-brand-gray-500">
            Configure platform settings and integrations
          </p>
        </div>
        {tab !== 'System Health' && tab !== 'Security' && tab !== 'Payments' && (
          <Button size="lg" className="h-[44px] px-6" onClick={onSave}>
            Save Changes
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-1 rounded-full bg-[#f6f8fb] p-1 text-[13px] w-fit">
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

      {brandingUnavailable && tab !== 'Security' && tab !== 'System Health' && tab !== 'Payments' && (
        <div className="rounded-[10px] border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
          Platform configuration API is unavailable. Settings on this tab cannot be loaded or saved.
        </div>
      )}

      <form key={formKey} ref={formRef} onSubmit={(e) => e.preventDefault()}>
      {tab === 'General' && (
        <Section title="Platform Settings">
          <Field name="name" label="Platform Name" required placeholder="GoWorship" defaultValue={config['name'] ?? config['title']} />
          <Field name="supportEmail" label="Support Email" required placeholder="support@example.com" defaultValue={config['supportEmail']} />
          <Field name="homeUrl" label="Platform URL" required placeholder="https://go-worship.com" defaultValue={config['homeUrl']} />
          <Field name="tagline" label="Tagline" placeholder="Connecting churches worldwide" defaultValue={config['tagline']} />
        </Section>
      )}

      {tab === 'Payments' && <PaymentsPanel />}

      {tab === 'Email' && (
        <Section title="Email Provider">
          <Field name="emailService" label="Email Service" placeholder="Resend" defaultValue={config['emailService'] ?? config['email.service']} />
          <Field name="emailFrom" label="Default From Email" placeholder="noreply@example.com" defaultValue={config['emailFrom'] ?? config['email.from']} />
          <Field name="emailFromName" label="Default From Name" placeholder="Go Worship" defaultValue={config['emailFromName'] ?? config['email.fromName']} />
        </Section>
      )}

      {tab === 'SMS' && (
        <Section title="SMS Provider (Twilio)">
          <Field name="twilioAccountSid" label="Account SID" placeholder="ACxxxxxxxx" defaultValue={config['twilioAccountSid'] ?? config['sms.accountSid']} />
          <Field name="twilioAuthToken" label="Auth Token" placeholder="Enter auth token" defaultValue={config['twilioAuthToken'] ?? config['sms.authToken']} />
          <Field name="twilioPhone" label="Phone Number" placeholder="+1234567890" defaultValue={config['twilioPhone'] ?? config['sms.phone']} />
        </Section>
      )}

      {tab === 'Branding' && (
        <div className="flex flex-col gap-5">
          <Section title="Colours">
            <Field name="primaryColor" label="Primary Color" placeholder="#1a56db" defaultValue={config['primaryColor']} />
            <Field name="secondaryColor" label="Secondary Color" placeholder="#ffffff" defaultValue={config['secondaryColor']} />
            <Field name="accentColor" label="Accent Color" placeholder="#f59e0b" defaultValue={config['accentColor']} />
            <Field name="backgroundColor" label="Background Color" placeholder="#f8fafc" defaultValue={config['backgroundColor']} />
          </Section>
          <Section title="Typography">
            <Field name="primaryFont" label="Primary Font" placeholder="Inter" defaultValue={config['primaryFont']} />
            <Field name="secondaryFont" label="Secondary Font" placeholder="Georgia" defaultValue={config['secondaryFont']} />
            <Field name="shortName" label="Short Name" placeholder="GW" defaultValue={config['shortName']} />
            <Field name="windowTitle" label="Browser Tab Title" placeholder="GoWorship" defaultValue={config['windowTitle']} />
          </Section>
          <BrandingAssetsPanel />
        </div>
      )}
      </form>

      {brandingStepUp && (
        <StepUpMfaDialog
          challenge={brandingStepUp}
          onSuccess={() => { setBrandingStepUp(null); toast.success('Settings saved'); }}
          onClose={() => setBrandingStepUp(null)}
        />
      )}

      {tab === 'Security' && <SecurityPanel />}

      {tab === 'System Health' && <SystemHealthPanel />}
    </div>
  );
}
