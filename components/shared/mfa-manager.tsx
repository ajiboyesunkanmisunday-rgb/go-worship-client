'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check, Loader2, Mail, MessageSquare, ShieldCheck, Smartphone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  getMfaSettings,
  beginMfaEnrollment,
  completeEmailMfaEnrollment,
  completeTotpMfaEnrollment,
  updateMfaPreferences,
  disableMfaEnrollment,
  type MfaSettings,
} from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';

type MfaMethod = 'OTP_EMAIL' | 'TOTP' | 'OTP_SMS';

type Enrolling = {
  method: 'OTP_EMAIL' | 'TOTP';
  tokenId?: string;
  secret?: string;
  otpauth?: string;
  qrCodeUrl?: string;
};

function isTotpServerBug(e: unknown): boolean {
  if (!(e instanceof ApiError) || e.status !== 400) return false;
  const body = e.body as { fieldErrors?: { field?: string }[]; message?: string } | null;
  const fe = body?.fieldErrors;
  if (Array.isArray(fe) && fe.some((f) => String(f?.field).toLowerCase() === 'tenantid'))
    return true;
  return typeof body?.message === 'string' && /constraint|tenant/i.test(body.message);
}

function otpauthUri(secret?: string, provided?: string): string | null {
  if (provided && provided.startsWith('otpauth://')) return provided;
  if (!secret) return null;
  const issuer = 'Go-Worship';
  return `otpauth://totp/${encodeURIComponent(issuer)}?secret=${encodeURIComponent(
    secret.replace(/\s+/g, '')
  )}&issuer=${encodeURIComponent(issuer)}`;
}

const METHODS: {
  key: MfaMethod;
  title: string;
  subtitle: string;
  desc: string;
  badge?: string;
  icon: typeof Mail;
}[] = [
  {
    key: 'TOTP',
    title: 'Authenticator app',
    subtitle: 'Most secure',
    desc: 'Use Google Authenticator, Authy, or 1Password to generate one-time codes.',
    icon: Smartphone,
  },
  {
    key: 'OTP_EMAIL',
    title: 'Email code',
    subtitle: 'Send code by email',
    desc: 'We\'ll email a one-time verification code each time you sign in.',
    icon: Mail,
  },
  {
    key: 'OTP_SMS',
    title: 'Text message (SMS)',
    subtitle: 'Coming soon',
    desc: 'Receive a one-time code by text message to your phone.',
    badge: 'Coming soon',
    icon: MessageSquare,
  },
];

export function MfaManager() {
  const [settings, setSettings] = useState<MfaSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null);
  const [selected, setSelected] = useState<MfaMethod | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [totpUnavailable, setTotpUnavailable] = useState(false);

  const refresh = async () => {
    try {
      const res = await getMfaSettings();
      setSettings(res.data ?? null);
    } catch {
      // Not available — stay as not configured.
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);

  const enrolled = new Set<string>(settings?.enrolledMethods ?? []);
  if (settings?.totpEnrolled) enrolled.add('TOTP');
  const anyEnabled = (settings?.mfaEnabled ?? false) || enrolled.size > 0;
  const enrolledList = METHODS.filter((m) => enrolled.has(m.key));
  const preferred = settings?.preferredMethod ?? enrolledList[0]?.key ?? '';
  const primaryMethod = preferred && enrolled.has(preferred) ? preferred : (enrolledList[0]?.key ?? '');

  async function startEnrol(method: 'OTP_EMAIL' | 'TOTP') {
    setBusy(`begin:${method}`);
    setCode('');
    try {
      const raw = await beginMfaEnrollment({ method });
      const r = ((raw as Record<string, unknown>).data as Record<string, unknown> | undefined) ?? (raw as Record<string, unknown>);
      if (method === 'OTP_EMAIL') {
        const tokenId = r.tokenId ? String(r.tokenId) : undefined;
        setEnrolling({ method, tokenId });
        toast.success('Code sent to your email');
      } else {
        const secret = r.secret ? String(r.secret) : undefined;
        const otpauth = r.otpauthUri ? String(r.otpauthUri) : undefined;
        const qrCodeUrl = typeof r.qrCodeUrl === 'string' && r.qrCodeUrl.startsWith('data:image/')
          ? r.qrCodeUrl
          : undefined;
        setEnrolling({ method, secret, otpauth, qrCodeUrl });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not start setup');
    } finally {
      setBusy(null);
    }
  }

  async function confirmEnrol() {
    if (!enrolling || code.trim().length < 4) return;
    setBusy('complete');
    try {
      if (enrolling.method === 'OTP_EMAIL') {
        await completeEmailMfaEnrollment({
          method: 'OTP_EMAIL',
          tokenId: enrolling.tokenId ?? '',
          code: code.trim(),
        });
      } else {
        await completeTotpMfaEnrollment({
          method: 'TOTP',
          secret: enrolling.secret ?? '',
          code: code.trim(),
          makePreferred: true,
        });
      }
      toast.success('Two-factor authentication enabled');
      setEnrolling(null);
      setSelected(null);
      setCode('');
      await refresh();
    } catch (e) {
      if (enrolling.method === 'TOTP' && isTotpServerBug(e)) {
        toast.error(
          'Authenticator-app setup is temporarily unavailable due to a server issue. Use "Email code" for now.'
        );
        setTotpUnavailable(true);
        setEnrolling(null);
        setCode('');
      } else {
        toast.error(e instanceof Error ? e.message : 'That code did not match');
      }
    } finally {
      setBusy(null);
    }
  }

  async function disable(method: 'OTP_EMAIL' | 'TOTP') {
    setBusy(`disable:${method}`);
    try {
      await disableMfaEnrollment(method);
      toast.success('Method removed');
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not remove that method');
    } finally {
      setBusy(null);
    }
  }

  async function makePreferred(method: string) {
    setBusy(`prefer:${method}`);
    try {
      await updateMfaPreferences({ enabled: true, preferredMethod: method });
      toast.success('Preferred method updated');
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not update preference');
    } finally {
      setBusy(null);
    }
  }

  function handleSelect(key: MfaMethod) {
    const isSms = key === 'OTP_SMS';
    if (isSms) return;
    if (enrolled.has(key)) return;
    if (selected === key) {
      setSelected(null);
      setEnrolling(null);
      setCode('');
    } else {
      setSelected(key);
      setEnrolling(null);
      setCode('');
    }
  }

  return (
    <div className="rounded-[14px] bg-white p-6">
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <ShieldCheck className="size-5 text-[#22a45d]" aria-hidden="true" />
        <h2 className="text-[18px] font-bold">Two-factor authentication</h2>
        {!loading && anyEnabled ? (
          <span className="rounded-full bg-[#e7f7ee] px-2.5 py-0.5 text-[11px] font-medium text-[#22a45d]">On</span>
        ) : !loading ? (
          <span className="rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-[11px] font-medium text-[#6b7280]">Off</span>
        ) : null}
      </div>
      <p className="mt-1 text-[13px] text-brand-gray-500">
        Add a second step when signing in, so a password alone isn&apos;t enough.
      </p>

      {loading ? (
        <div className="mt-6 flex items-center gap-2 text-[13px] text-brand-gray-500">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading your security settings…
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {METHODS.map((m) => {
            const on = enrolled.has(m.key);
            const isSelected = selected === m.key;
            const isSms = m.key === 'OTP_SMS';
            const isPreferred = primaryMethod === m.key && on;
            const Icon = m.icon;
            const totpBlocked = m.key === 'TOTP' && totpUnavailable && !on;

            return (
              <div key={m.key} className="flex flex-col">
                {/* Method card */}
                <button
                  type="button"
                  disabled={isSms || !!busy}
                  onClick={() => handleSelect(m.key)}
                  className={cn(
                    'flex w-full items-center gap-4 rounded-[12px] border p-4 text-left transition-all',
                    isSms
                      ? 'cursor-default border-[#ededed] bg-[#fafafa] opacity-70'
                      : on
                        ? 'border-[#22a45d]/30 bg-[#f0faf4] cursor-default'
                        : isSelected
                          ? 'border-brand-blue bg-[#f0f4ff] shadow-sm'
                          : 'border-[#ededed] bg-white hover:border-brand-blue/40 hover:bg-[#f8f9ff]'
                  )}
                >
                  {/* Radio indicator */}
                  {!on && !isSms && (
                    <span
                      className={cn(
                        'flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-all',
                        isSelected
                          ? 'border-brand-blue bg-brand-blue'
                          : 'border-[#d1d5db] bg-white'
                      )}
                    >
                      {isSelected && <span className="size-2 rounded-full bg-white" />}
                    </span>
                  )}

                  {/* Enrolled check */}
                  {on && (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#22a45d]">
                      <Check className="size-3 text-white" aria-hidden="true" />
                    </span>
                  )}

                  {/* Icon */}
                  <span
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-[10px]',
                      on
                        ? 'bg-[#e7f7ee] text-[#22a45d]'
                        : isSelected
                          ? 'bg-brand-blue/10 text-brand-blue'
                          : 'bg-[#f2f2f2] text-brand-gray-500'
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>

                  {/* Text */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-[#111]">{m.title}</span>
                      {m.subtitle && !on && !isSms && (
                        <span className="text-[12px] text-brand-gray-500">· {m.subtitle}</span>
                      )}
                      {on && isPreferred && (
                        <span className="rounded-full bg-[#eef1ff] px-2 py-0.5 text-[10px] font-medium text-brand-blue">
                          Preferred
                        </span>
                      )}
                      {m.badge && (
                        <span className="rounded-full bg-[#fff4e5] px-2.5 py-0.5 text-[11px] font-medium text-[#ff8d28]">
                          {m.badge}
                        </span>
                      )}
                      {on && (
                        <span className="text-[12px] font-medium text-[#22a45d]">· Enabled</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-brand-gray-500">{m.desc}</p>
                    {totpBlocked && (
                      <p className="mt-1 text-[12px] font-medium text-[#b45309]">
                        Temporarily unavailable — use Email code for now.
                      </p>
                    )}
                  </div>

                  {/* Right actions for enrolled methods */}
                  {on && (
                    <div className="ml-auto flex shrink-0 items-center gap-2">
                      {enrolled.size > 1 && m.key !== 'OTP_SMS' && !isPreferred && (
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={(e) => { e.stopPropagation(); makePreferred(m.key); }}
                          className="rounded-[6px] border border-[#e5e5e5] bg-white px-3 py-1.5 text-[12px] font-medium text-brand-gray-500 transition-colors hover:border-brand-blue/30 hover:text-brand-blue disabled:opacity-50"
                        >
                          {busy === `prefer:${m.key}` ? 'Saving…' : 'Make preferred'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!!busy}
                        onClick={(e) => { e.stopPropagation(); disable(m.key as 'OTP_EMAIL' | 'TOTP'); }}
                        className="rounded-[6px] border border-[#e5e5e5] bg-white px-3 py-1.5 text-[12px] font-medium text-red-500 transition-colors hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
                      >
                        {busy === `disable:${m.key}` ? 'Removing…' : 'Remove'}
                      </button>
                    </div>
                  )}
                </button>

                {/* Inline enrollment panel — expands when card is selected */}
                {isSelected && !on && !isSms && (
                  <div className="mt-1 rounded-b-[12px] border border-t-0 border-brand-blue bg-[#f8faff] px-5 py-4">
                    {enrolling?.method === m.key ? (
                      <>
                        {m.key === 'TOTP' ? (
                          <div className="flex flex-col gap-3">
                            <div>
                              <p className="text-[14px] font-semibold text-[#111]">
                                Add this account to your authenticator app
                              </p>
                              <p className="mt-0.5 text-[13px] text-brand-gray-500">
                                Scan the QR code with Google Authenticator, Authy, or 1Password,
                                then enter the 6-digit code it shows.
                              </p>
                            </div>

                            {enrolling.qrCodeUrl ? (
                              <div className="flex w-fit justify-center rounded-[10px] bg-white p-3 shadow-sm">
                                <img src={enrolling.qrCodeUrl} width={160} height={160} alt="QR code for authenticator app" />
                              </div>
                            ) : otpauthUri(enrolling.secret, enrolling.otpauth) ? (
                              <div className="flex w-fit justify-center rounded-[10px] bg-white p-3 shadow-sm">
                                <QRCodeSVG
                                  value={otpauthUri(enrolling.secret, enrolling.otpauth)!}
                                  size={160}
                                  level="M"
                                />
                              </div>
                            ) : null}

                            {enrolling.secret && (
                              <div>
                                <p className="text-[12px] text-brand-gray-500">Can&apos;t scan? Enter this key manually:</p>
                                <code className="mt-1 block break-all rounded-[8px] bg-white px-3 py-2 font-mono text-[13px] tracking-wide shadow-sm">
                                  {enrolling.secret}
                                </code>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-[14px] font-semibold text-[#111]">Enter the code we just sent to your email</p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <Input
                            value={code}
                            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                            placeholder="123456"
                            inputMode="numeric"
                            className="h-[44px] w-[140px] text-center tracking-[0.3em]"
                            aria-label="Verification code"
                          />
                          <Button
                            disabled={busy === 'complete' || code.trim().length < 4}
                            onClick={confirmEnrol}
                          >
                            {busy === 'complete' ? 'Verifying…' : 'Verify & enable'}
                          </Button>
                          <Button
                            variant="outline"
                            disabled={busy === 'complete'}
                            onClick={() => { setEnrolling(null); setCode(''); }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[14px] font-semibold text-[#111]">
                            Set up {m.title.toLowerCase()}
                          </p>
                          <p className="text-[13px] text-brand-gray-500">{m.desc}</p>
                        </div>
                        <Button
                          disabled={!!busy || totpBlocked}
                          onClick={() => startEnrol(m.key as 'OTP_EMAIL' | 'TOTP')}
                        >
                          {busy === `begin:${m.key}` ? 'Starting…' : 'Continue'}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
