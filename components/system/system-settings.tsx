'use client';

import { Fragment, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { cn } from '@/lib/utils';
import { COLOUR_GROUPS } from '@/lib/api/template-design';
import { ApiError } from '@/lib/api/client';
import {
  getSystemBranding,
  updateSystemBranding,
  toBrandingUpdate,
  type SystemBrandingFull,
} from '@/lib/api/system';
import { changePassword as apiChangePassword, isStepUpChallenge } from '@/lib/api/auth';
import type { StepUpMfaChallengeResponse } from '@/lib/api/auth';
import { StepUpMfaDialog } from '@/components/shared/step-up-mfa-dialog';
import { MfaManager } from '@/components/shared/mfa-manager';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { LoadError } from '@/components/shared/load-error';
import { KeyRound } from 'lucide-react';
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

type SettingKey =
  | 'name' | 'supportEmail' | 'homeUrl' | 'tagline'
  | 'primaryColor' | 'secondaryColor' | 'accentColor' | 'backgroundColor'
  | 'primaryFont' | 'secondaryFont' | 'shortName' | 'windowTitle';

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-[#eee] p-6">
      <h2 className="text-[16px] font-bold">{title}</h2>
      {hint && <p className="mt-1 text-[13px] text-brand-gray-500">{hint}</p>}
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">{children}</div>
    </div>
  );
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
  const [branding, setBranding] = useState<SystemBrandingFull | null>(null);
  const [loadFailure, setLoadFailure] = useState<'unavailable' | 'failed' | null>(null);
  const [saving, setSaving] = useState(false);
  const [brandingStepUp, setBrandingStepUp] = useState<StepUpMfaChallengeResponse | null>(null);

  const load = useCallback(() => {
    getSystemBranding()
      .then((record) => {
        setBranding(record);
        setLoadFailure(null);
      })
      .catch((e) => setLoadFailure(isUnavailableError(e) ? 'unavailable' : 'failed'));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const usesBranding = tab === 'General' || tab === 'Branding';

  const field = (name: SettingKey, label: string, placeholder: string, required?: boolean) => (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-[#333]">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </span>
      <Input
        className="h-[48px]"
        placeholder={placeholder}
        disabled={!branding}
        value={branding?.[name] ?? ''}
        onChange={(e) => setBranding((record) => record && { ...record, [name]: e.target.value })}
      />
    </label>
  );

  const onSave = async () => {
    if (!branding) return;
    setSaving(true);
    try {
      const result = await updateSystemBranding(toBrandingUpdate(branding));
      if (isStepUpChallenge(result)) {
        setBrandingStepUp(result);
        return;
      }
      toast.success(tab === 'Branding' ? 'Branding settings saved' : 'Platform settings saved');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save settings');
    } finally {
      setSaving(false);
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
        {usesBranding && (
          <Button size="lg" className="h-[44px] px-6" disabled={!branding || saving} onClick={() => void onSave()}>
            {saving ? 'Saving…' : 'Save Changes'}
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

      {usesBranding && loadFailure === 'unavailable' && (
        <UnavailableNotice title="Platform settings are not available">
          Your account cannot view these settings on this server.
        </UnavailableNotice>
      )}
      {usesBranding && loadFailure === 'failed' && (
        <LoadError message="Platform settings could not be loaded." onRetry={load} />
      )}

      {tab === 'General' && (
        <Section title="Platform Settings">
          {field('name', 'Platform Name', 'GoWorship', true)}
          {field('supportEmail', 'Support Email', 'support@example.com', true)}
          {field('homeUrl', 'Platform URL', 'https://go-worship.com', true)}
          {field('tagline', 'Tagline', 'Connecting churches worldwide')}
        </Section>
      )}

      {tab === 'Payments' && <PaymentsPanel />}

      {tab === 'Email' && (
        <UnavailableNotice title="Email provider settings are not available here">
          The email provider is set up on the server and cannot be viewed or changed from this page.
        </UnavailableNotice>
      )}

      {tab === 'SMS' && (
        <UnavailableNotice title="SMS provider settings are not available here">
          The SMS provider is set up on the server and cannot be viewed or changed from this page.
        </UnavailableNotice>
      )}

      {tab === 'Branding' && (
        <div className="flex flex-col gap-5">
          {COLOUR_GROUPS.map((group) => (
            <Section key={group.title} title={group.title} hint={group.hint}>
              {group.fields.map(({ key, label }) => (
                <Fragment key={key}>{field(key, label, '#263C87')}</Fragment>
              ))}
            </Section>
          ))}
          <Section title="Typography">
            {field('primaryFont', 'Primary Font', 'Inter')}
            {field('secondaryFont', 'Secondary Font', 'Georgia')}
            {field('shortName', 'Short Name', 'GW')}
            {field('windowTitle', 'Browser Tab Title', 'GoWorship')}
          </Section>
          <BrandingAssetsPanel />
        </div>
      )}

      {brandingStepUp && (
        <StepUpMfaDialog
          challenge={brandingStepUp}
          onSuccess={() => { setBrandingStepUp(null); toast.success('Settings saved'); }}
          onClose={() => setBrandingStepUp(null)}
        />
      )}

      {tab === 'Security' && <SecurityPanel />}

      {tab === 'System Health' && (
        <UnavailableNotice title="System health is not available">
          The platform does not report the status of its services to this page.
        </UnavailableNotice>
      )}
    </div>
  );
}
