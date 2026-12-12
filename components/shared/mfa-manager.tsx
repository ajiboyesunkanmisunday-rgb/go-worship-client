'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUp,
  Check,
  KeyRound,
  Loader2,
  Mail,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadError } from '@/components/shared/load-error';
import { cn } from '@/lib/utils';
import {
  getMfaSettings,
  beginMfaEnrollment,
  completeOtpEnrollment,
  completeTotpMfaEnrollment,
  completePasskeyEnrollment,
  updateMfaPreferences,
  disableMfaEnrollment,
  type MfaSettings,
} from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';
import { rememberDefaultMethod } from '@/lib/sign-in-method';
import { createPasskey, passkeyError, passkeyOptions, passkeysSupported } from '@/lib/passkey';

type MfaMethod = 'OTP_EMAIL' | 'TOTP' | 'OTP_SMS' | 'PASSKEY';

/** A method that is finished by typing a code; a passkey is finished by the browser. */
type Enrolling = {
  method: Exclude<MfaMethod, 'PASSKEY'>;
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

const METHOD_DEFS: {
  key: MfaMethod;
  title: string;
  desc: string;
  icon: typeof Mail;
  defaultPriority: number;
}[] = [
  {
    key: 'TOTP',
    title: 'Authenticator app',
    desc: 'Use Google Authenticator, Authy, or 1Password to generate one-time codes.',
    icon: Smartphone,
    defaultPriority: 1,
  },
  {
    key: 'OTP_EMAIL',
    title: 'Email code',
    desc: 'A one-time verification code is sent to your email each time you sign in.',
    icon: Mail,
    defaultPriority: 2,
  },
  {
    key: 'OTP_SMS',
    title: 'Text message (SMS)',
    desc: 'A one-time code is sent by text message to the phone number on your profile.',
    icon: MessageSquare,
    defaultPriority: 3,
  },
  {
    key: 'PASSKEY',
    title: 'Passkey or security key',
    desc: 'Use your fingerprint, face, screen lock or a security key. Nothing to type.',
    icon: KeyRound,
    defaultPriority: 4,
  },
];

export function MfaManager() {
  const [settings, setSettings] = useState<MfaSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null);
  const [selected, setSelected] = useState<MfaMethod | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [totpUnavailable, setTotpUnavailable] = useState(false);

  const refresh = async () => {
    try {
      const res = await getMfaSettings();
      setSettings(res.data ?? null);
      if (res.data) rememberDefaultMethod(res.data.preferredMethod);
      setLoadFailed(!res.data);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const retry = () => {
    setLoading(true);
    void refresh();
  };

  useEffect(() => { refresh(); }, []);

  const enrolled = new Set<string>(settings?.enrolledMethods ?? []);
  if (settings?.totpEnrolled) enrolled.add('TOTP');
  const anyEnabled = (settings?.mfaEnabled ?? false) || enrolled.size > 0;
  const preferredMethod = settings?.preferredMethod ?? null;

  // Build ordered method list: preferred first, then by defaultPriority
  const orderedMethods = [...METHOD_DEFS].sort((a, b) => {
    const aEnrolled = enrolled.has(a.key);
    const bEnrolled = enrolled.has(b.key);
    if (aEnrolled && !bEnrolled) return -1;
    if (!aEnrolled && bEnrolled) return 1;
    if (a.key === preferredMethod) return -1;
    if (b.key === preferredMethod) return 1;
    return a.defaultPriority - b.defaultPriority;
  });

  const enrolledOrdered = orderedMethods.filter((m) => enrolled.has(m.key));

  async function enrolPasskey(started: Record<string, unknown>) {
    await completePasskeyEnrollment({
      method: 'PASSKEY',
      credentialJson: await createPasskey(passkeyOptions(started)),
      deviceDisplayName: `Passkey added ${new Date().toLocaleDateString()}`,
      makePreferred: true,
    });
    toast.success('Passkey added');
    setSelected(null);
    await refresh();
  }

  async function startEnrol(method: MfaMethod) {
    setBusy(`begin:${method}`);
    setCode('');
    try {
      const raw = await beginMfaEnrollment({ method });
      const r = ((raw as Record<string, unknown>).data as Record<string, unknown> | undefined) ?? (raw as Record<string, unknown>);
      if (method === 'PASSKEY') {
        await enrolPasskey(r);
      } else if (method !== 'TOTP') {
        const tokenId = r.tokenId ? String(r.tokenId) : undefined;
        setEnrolling({ method, tokenId });
        toast.success(method === 'OTP_SMS' ? 'Code sent to your phone' : 'Code sent to your email');
      } else {
        const secret = r.secret ? String(r.secret) : undefined;
        const otpauth = r.otpauthUri ? String(r.otpauthUri) : undefined;
        const qrCodeUrl = typeof r.qrCodeUrl === 'string' && r.qrCodeUrl.startsWith('data:image/')
          ? r.qrCodeUrl
          : undefined;
        setEnrolling({ method, secret, otpauth, qrCodeUrl });
      }
    } catch (e) {
      if (method === 'PASSKEY') toast.error(passkeyError(e));
      else toast.error(e instanceof Error ? e.message : 'Could not start setup');
    } finally {
      setBusy(null);
    }
  }

  async function confirmEnrol() {
    if (!enrolling || code.trim().length < 4) return;
    setBusy('complete');
    try {
      if (enrolling.method !== 'TOTP') {
        await completeOtpEnrollment({
          method: enrolling.method,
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

  async function disable(method: MfaMethod) {
    setBusy(`disable:${method}`);
    try {
      await disableMfaEnrollment(method);
      toast.success('Method disabled');
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not disable that method');
    } finally {
      setBusy(null);
    }
  }

  async function makePreferred(method: MfaMethod) {
    setBusy(`prefer:${method}`);
    try {
      await updateMfaPreferences({ enabled: true, preferredMethod: method });
      toast.success('Priority updated — this method will be used first at sign-in');
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not update preference');
    } finally {
      setBusy(null);
    }
  }

  async function movePriority(method: MfaMethod, direction: 'up' | 'down') {
    // Swap this method's preferred status with its neighbour
    const currentIdx = enrolledOrdered.findIndex((m) => m.key === method);
    const targetIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
    if (targetIdx < 0 || targetIdx >= enrolledOrdered.length) return;
    const targetMethod = enrolledOrdered[targetIdx];
    // Make the target the new preferred if moving up, or move self up
    await makePreferred(direction === 'up' ? method : targetMethod.key);
  }

  function handleSelect(key: MfaMethod) {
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
        {loading || loadFailed ? null : anyEnabled ? (
          <span className="rounded-full bg-[#e7f7ee] px-2.5 py-0.5 text-[11px] font-medium text-[#22a45d]">On</span>
        ) : (
          <span className="rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-[11px] font-medium text-[#6b7280]">Off</span>
        )}
      </div>
      <p className="mt-1 text-[13px] text-brand-gray-500">
        Add a second verification step at sign-in. When multiple methods are active, sign-in uses the highest-priority one.
      </p>

      {loading ? (
        <div className="mt-6 flex items-center gap-2 text-[13px] text-brand-gray-500">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading your security settings…
        </div>
      ) : loadFailed ? (
        <LoadError
          className="mt-6"
          message="Your two-factor settings could not be loaded."
          onRetry={retry}
        />
      ) : (
        <>
          {/* Active methods — priority list */}
          {enrolledOrdered.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-brand-gray-500">
                Active methods — priority order
              </p>
              <div className="flex flex-col gap-2">
                {enrolledOrdered.map((m, idx) => {
                  const isPreferred = m.key === preferredMethod || (idx === 0 && !preferredMethod);
                  const Icon = m.icon;
                  const isFirst = idx === 0;
                  const isLast = idx === enrolledOrdered.length - 1;

                  return (
                    <div
                      key={m.key}
                      className={cn(
                        'flex flex-wrap items-center gap-3 rounded-[12px] border p-4 transition-all',
                        isPreferred
                          ? 'border-brand-blue/30 bg-brand-blue/10'
                          : 'border-[#ededed] bg-white'
                      )}
                    >
                      {/* Priority badge */}
                      <div
                        className={cn(
                          'flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold',
                          isPreferred
                            ? 'bg-brand-blue text-white'
                            : 'bg-[#f2f2f2] text-brand-gray-500'
                        )}
                      >
                        {idx + 1}
                      </div>

                      {/* Icon */}
                      <span
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-[9px]',
                          isPreferred ? 'bg-brand-blue/10 text-brand-blue' : 'bg-[#f2f2f2] text-brand-gray-500'
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>

                      {/* Text */}
                      <div className="min-w-[150px] flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[14px] font-semibold text-[#111]">{m.title}</span>
                          {isPreferred && (
                            <span className="rounded-full bg-brand-blue px-2 py-0.5 text-[10px] font-semibold text-white">
                              Preferred
                            </span>
                          )}
                          <span className="flex items-center gap-1 rounded-full bg-[#e7f7ee] px-2 py-0.5 text-[10px] font-medium text-[#22a45d]">
                            <Check className="size-2.5" /> Active
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-brand-gray-500">{m.desc}</p>
                      </div>

                      {/* Controls */}
                      <div className="ml-auto flex shrink-0 items-center gap-2 sm:flex-col sm:items-end sm:gap-1.5">
                        {/* Priority arrows */}
                        {enrolledOrdered.length > 1 && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isFirst || !!busy}
                              onClick={() => void movePriority(m.key, 'up')}
                              title="Move up (higher priority)"
                              className="flex size-6 items-center justify-center rounded border border-[#e5e5e5] bg-white text-brand-gray-500 hover:border-brand-blue/40 hover:text-brand-blue disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowUp className="size-3" />
                            </button>
                            <button
                              type="button"
                              disabled={isLast || !!busy}
                              onClick={() => void movePriority(m.key, 'down')}
                              title="Move down (lower priority)"
                              className="flex size-6 items-center justify-center rounded border border-[#e5e5e5] bg-white text-brand-gray-500 hover:border-brand-blue/40 hover:text-brand-blue disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowDown className="size-3" />
                            </button>
                          </div>
                        )}
                        {/* Disable button */}
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() => void disable(m.key)}
                          className="flex items-center gap-1 rounded-[6px] border border-[#e5e5e5] bg-white px-2.5 py-1 text-[11px] font-medium text-brand-gray-500 transition-colors hover:border-[#f9b8b8] hover:bg-[#fff5f5] hover:text-red-500 disabled:opacity-50"
                        >
                          {busy === `disable:${m.key}` ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <ToggleLeft className="size-3" />
                          )}
                          {busy === `disable:${m.key}` ? 'Disabling…' : 'Disable'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add more methods */}
          <div className="mt-5">
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-brand-gray-500">
              {enrolledOrdered.length > 0 ? 'Add another method' : 'Choose a method to enable'}
            </p>
            <div className="flex flex-col gap-2">
              {orderedMethods
                .filter((m) => !enrolled.has(m.key))
                // Offered only where both the account and the browser can use one.
                .filter((m) => m.key !== 'PASSKEY' || (passkeysSupported() && !!settings?.eligibleMethods?.includes('PASSKEY')))
                .map((m) => {
                  const isSelected = selected === m.key;
                  const needsPhone = m.key === 'OTP_SMS' && !settings?.otpSmsAvailable;
                  const Icon = m.icon;
                  const totpBlocked = m.key === 'TOTP' && totpUnavailable;

                  return (
                    <div key={m.key} className="flex flex-col">
                      <button
                        type="button"
                        disabled={needsPhone || !!busy}
                        onClick={() => handleSelect(m.key)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-[12px] border p-4 text-left transition-all',
                          needsPhone
                            ? 'cursor-default border-[#ededed] bg-[#fafafa] opacity-60'
                            : isSelected
                              ? 'border-brand-blue bg-brand-blue/10 shadow-sm'
                              : 'border-[#ededed] bg-white hover:border-brand-blue/40 hover:bg-[#f8f9ff]'
                        )}
                      >
                        {/* Radio */}
                        {!needsPhone && (
                          <span
                            className={cn(
                              'flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-all',
                              isSelected ? 'border-brand-blue bg-brand-blue' : 'border-[#d1d5db] bg-white'
                            )}
                          >
                            {isSelected && <span className="size-1.5 rounded-full bg-white" />}
                          </span>
                        )}

                        {/* Icon */}
                        <span
                          className={cn(
                            'flex size-9 shrink-0 items-center justify-center rounded-[9px]',
                            isSelected ? 'bg-brand-blue/10 text-brand-blue' : 'bg-[#f2f2f2] text-brand-gray-500'
                          )}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>

                        {/* Text */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[14px] font-semibold text-[#111]">{m.title}</span>
                            {m.key === 'TOTP' && (
                              <span className="rounded-full bg-[#eef1ff] px-2 py-0.5 text-[10px] font-medium text-brand-blue">
                                Most secure
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[12px] leading-snug text-brand-gray-500">{m.desc}</p>
                          {needsPhone && (
                            <p className="mt-1 text-[11px] font-medium text-[#b45309]">
                              Add a phone number to your profile to use this.
                            </p>
                          )}
                          {totpBlocked && (
                            <p className="mt-1 text-[11px] font-medium text-[#b45309]">
                              Temporarily unavailable — use Email code for now.
                            </p>
                          )}
                        </div>

                        {!needsPhone && (
                          <ToggleRight
                            className={cn(
                              'ml-auto size-5 shrink-0 transition-colors',
                              isSelected ? 'text-brand-blue' : 'text-[#d1d5db]'
                            )}
                          />
                        )}
                      </button>

                      {/* Inline enrollment panel */}
                      {isSelected && !needsPhone && (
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
                                      Scan the QR code, then enter the 6-digit code it shows.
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
                                <p className="text-[14px] font-semibold text-[#111]">
                                  Enter the code we just sent to your {m.key === 'OTP_SMS' ? 'phone' : 'email'}
                                </p>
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
                                onClick={() => startEnrol(m.key)}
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
          </div>
        </>
      )}
    </div>
  );
}
