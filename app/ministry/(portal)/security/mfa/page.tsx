'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { useEffect, useState } from 'react';
import { Lock, Loader2, Shield } from 'lucide-react';
import {
  getTenantSecuritySettings,
  updateTenantSecuritySettings,
  getTenantSecurityPosture,
  type TenantSecuritySettings,
} from '@/lib/api/tenant';
import { Button } from '@/components/ui/button';
import { MfaManager } from '@/components/shared/mfa-manager';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';

type Posture = Record<string, unknown>;

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <p className="text-[14px] font-medium text-[#1a1a1a]">{label}</p>
        {description && <p className="mt-0.5 text-[12px] text-brand-gray-500">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50',
          checked ? 'bg-brand-blue' : 'bg-[#ddd]',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-5' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  );
}

export default function MfaSecurityPage() {
  const security = useLoad(getTenantSecuritySettings);
  const [edits, setEdits] = useState<Partial<TenantSecuritySettings>>({});
  const [posture, setPosture] = useState<Posture | null>(null);
  const [saving, setSaving] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const settings = security.data ? { ...security.data, ...edits } : null;

  useEffect(() => {
    getTenantSecurityPosture()
      .then((p) => setPosture(p as Posture | null))
      .catch(() => {});
  }, []);

  const toggle = (key: keyof TenantSecuritySettings, value: boolean) => {
    setEdits((prev) => ({ ...prev, [key]: value }));
  };

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await runWithStepUp(
        () => updateTenantSecuritySettings(settings),
        () => {
          toast.success('Security settings updated.');
          setEdits({});
          security.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Lock className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">MFA &amp; security</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Set up how you verify your own sign-in, and the sign-in policies for your organisation.
          </p>
        </div>
      </div>

      <MfaManager />

      {security.loading ? (
        <div role="status" aria-label="Loading" className="flex justify-center py-10">
          <Loader2 className="size-6 animate-spin text-brand-blue" />
        </div>
      ) : (
        <>
          {/* Security posture summary */}
          {posture && Object.keys(posture).length > 0 && (
            <div className="rounded-[14px] bg-white p-6">
              <div className="mb-4 flex items-center gap-2">
                <Shield className="size-5 text-brand-blue" />
                <SectionHeading>Security posture</SectionHeading>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {Object.entries(posture).map(([key, val]) => {
                  if (val === null || val === undefined || typeof val === 'object') return null;
                  const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
                  return (
                    <div key={key} className="rounded-[10px] border border-[#f0f0f0] p-4">
                      <p className="text-[11px] uppercase tracking-wide text-brand-gray-500">{label}</p>
                      <p className="mt-1 break-all text-[18px] font-bold text-[#333]">{String(val)}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Settings */}
          {settings ? (
            <div className="rounded-[14px] bg-white p-6">
              <SectionHeading className="mb-1">Authentication policies</SectionHeading>
              <p className="mb-2 text-[13px] text-brand-gray-400">
                These policies apply to all users signing in to your organisation.
              </p>
              <div className="divide-y divide-[#f5f5f5]">
                <ToggleRow
                  label="Require MFA"
                  description="All users must enrol in multi-factor authentication before they can sign in."
                  checked={settings.mfaRequired}
                  onChange={(v) => toggle('mfaRequired', v)}
                />
                <ToggleRow
                  label="CAPTCHA on login"
                  description="Show a CAPTCHA challenge on the sign-in form to prevent automated attacks."
                  checked={settings.captchaEnabled}
                  onChange={(v) => toggle('captchaEnabled', v)}
                />
                <ToggleRow
                  label="Adaptive authentication"
                  description="Automatically step up authentication when a login looks unusual."
                  checked={settings.adaptiveAuthenticationEnabled}
                  onChange={(v) => toggle('adaptiveAuthenticationEnabled', v)}
                />
                <ToggleRow
                  label="Remember trusted devices"
                  description="Allow users to skip MFA on devices they have previously verified."
                  checked={settings.rememberDeviceAllowed}
                  onChange={(v) => toggle('rememberDeviceAllowed', v)}
                />
                <ToggleRow
                  label="Lock account after failed attempts"
                  description={`Lock accounts after ${settings.maxFailedLoginAttempts ?? 5} consecutive failed sign-in attempts.`}
                  checked={settings.lockAccountOnFailedAttempts}
                  onChange={(v) => toggle('lockAccountOnFailedAttempts', v)}
                />
                <ToggleRow
                  label="Alert admin on high-risk login"
                  description="Send an email alert when a suspicious login is detected."
                  checked={settings.notifyAdminOnHighRiskLogin}
                  onChange={(v) => toggle('notifyAdminOnHighRiskLogin', v)}
                />
              </div>

              {settings.sessionTimeoutMinutes != null && (
                <div className="mt-4 flex items-center gap-3">
                  <label className="text-[13px] font-medium text-[#333]" htmlFor="session-timeout">
                    Session timeout (minutes)
                  </label>
                  <input
                    id="session-timeout"
                    type="number"
                    min={1}
                    max={1440}
                    value={settings.sessionTimeoutMinutes}
                    onChange={(e) =>
                      setEdits((prev) => ({ ...prev, sessionTimeoutMinutes: Number(e.target.value) }))
                    }
                    className="w-20 rounded-[8px] border border-[#e5e5e5] px-3 py-1.5 text-[13px] outline-none focus:border-brand-blue"
                  />
                </div>
              )}

              <div className="mt-6">
                <Button onClick={save} disabled={saving}>
                  {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Save settings
                </Button>
              </div>
            </div>
          ) : (
            <LoadError message="Security settings could not be loaded." onRetry={security.reload} />
          )}
        </>
      )}
      {stepUpDialog}
    </div>
  );
}
