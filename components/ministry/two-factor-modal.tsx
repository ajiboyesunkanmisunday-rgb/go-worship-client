'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  beginMfaEnrollment,
  completeTotpMfaEnrollment,
  completeEmailMfaEnrollment,
  type TotpEnrollBeginResponse,
  type OtpEmailEnrollBeginResponse,
} from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';

const METHODS = [
  {
    key: 'app',
    title: 'Authenticator app',
    desc: 'Use an app like Google Authenticator or Authy. This is the most secure option.',
    recommended: true,
  },
  {
    key: 'email',
    title: 'Email OTP',
    desc: 'Receive codes via email. Backup option, less secure if email is compromised.',
  },
  {
    key: 'sms',
    title: 'SMS Text Message',
    desc: 'Receive codes via text message. Convenient but vulnerable to SIM swapping.',
    disabled: true,
  },
  {
    key: 'passkey',
    title: 'Pass key',
    desc: 'Password-free login. Encrypted and synced.',
    disabled: true,
  },
];

type Step = 'pick' | 'totp-scan' | 'email-verify' | 'done';

/** Settings → Security → Set up Two-Factor Authentication. */
export function TwoFactorModal({
  open,
  onOpenChange,
  onEnrolled,
}: {
  open: boolean;
  onOpenChange(v: boolean): void;
  onEnrolled?: () => void;
}) {
  const [method, setMethod] = useState('app');
  const [step, setStep] = useState<Step>('pick');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [totpData, setTotpData] = useState<{ secret: string; uri: string } | null>(null);
  const [emailTokenId, setEmailTokenId] = useState<string | null>(null);
  const [code, setCode] = useState('');

  function reset() {
    setStep('pick');
    setMethod('app');
    setLoading(false);
    setError(null);
    setTotpData(null);
    setEmailTokenId(null);
    setCode('');
  }

  async function handleContinue() {
    if (method === 'sms' || method === 'passkey') return;
    setError(null);
    setLoading(true);
    try {
      if (method === 'app') {
        const raw = await beginMfaEnrollment({ method: 'TOTP' }) as Record<string, unknown>;
        // Backend wraps in {data: {...}} envelope
        const inner = (raw?.data as Record<string, unknown> | undefined) ?? raw as Record<string, unknown>;
        const res = inner as TotpEnrollBeginResponse;
        if (!res.secret || !res.otpauthUri) throw new Error('No TOTP data returned');
        setTotpData({ secret: res.secret, uri: res.otpauthUri });
        setStep('totp-scan');
      } else {
        const raw = await beginMfaEnrollment({ method: 'OTP_EMAIL' }) as Record<string, unknown>;
        const inner = (raw?.data as Record<string, unknown> | undefined) ?? raw as Record<string, unknown>;
        const res = inner as OtpEmailEnrollBeginResponse;
        setEmailTokenId(res.tokenId ?? null);
        setStep('email-verify');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to start enrollment. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyTotp() {
    if (!totpData || code.length < 6) return;
    setError(null);
    setLoading(true);
    try {
      await completeTotpMfaEnrollment({
        method: 'TOTP',
        secret: totpData.secret,
        code,
        makePreferred: true,
      });
      setStep('done');
      onEnrolled?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid code. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyEmail() {
    if (!emailTokenId || code.length < 6) return;
    setError(null);
    setLoading(true);
    try {
      await completeEmailMfaEnrollment({
        method: 'OTP_EMAIL',
        tokenId: emailTokenId,
        code,
      });
      setStep('done');
      onEnrolled?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid code. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    reset();
    onOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[90%] max-w-[460px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-[16px] bg-white px-7 py-7 data-[state=open]:animate-in data-[state=open]:zoom-in-95">
          <Dialog.Close className="absolute top-5 right-5 flex size-7 items-center justify-center rounded-full border border-[#ededed] text-black transition-opacity hover:opacity-70">
            <X className="size-4" />
            <span className="sr-only">Close</span>
          </Dialog.Close>

          {step === 'pick' && (
            <>
              <div>
                <Dialog.Title className="text-[20px] font-bold text-brand-blue">
                  Set up Two-Factor Authentication
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-[13px] text-[#333]">
                  Choose your 2FA method
                </Dialog.Description>
              </div>

              <div className="flex flex-col gap-3">
                {METHODS.map((m) => {
                  const on = method === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      disabled={m.disabled}
                      onClick={() => !m.disabled && setMethod(m.key)}
                      className={cn(
                        'flex items-start justify-between gap-4 rounded-[10px] border p-4 text-left transition-colors',
                        m.disabled ? 'cursor-not-allowed opacity-40' :
                        on ? 'border-[#34a853] bg-[#f7fdf9]' : 'border-[#ededed] hover:bg-[#f7f9fc]'
                      )}
                    >
                      <span className="flex flex-col gap-1">
                        <span className="flex items-center gap-2">
                          <span className="text-[15px] font-semibold text-brand-blue">{m.title}</span>
                          {m.recommended && (
                            <span className="rounded-full bg-[#e7f7ee] px-2 py-0.5 text-[10px] font-medium text-[#34a853]">
                              Recommended
                            </span>
                          )}
                        </span>
                        <span className="max-w-[300px] text-[12px] leading-snug text-brand-gray-500">
                          {m.desc}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border-2',
                          on ? 'border-[#34a853]' : 'border-[#cdcdcd]'
                        )}
                      >
                        {on && <span className="size-2 rounded-full bg-[#34a853]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {error && <p className="text-[13px] text-destructive">{error}</p>}

              <Button
                size="lg"
                className="mt-1 h-[48px] w-full"
                disabled={loading || method === 'sms' || method === 'passkey'}
                onClick={handleContinue}
              >
                {loading ? 'Starting…' : 'Continue'}
              </Button>
            </>
          )}

          {step === 'totp-scan' && totpData && (
            <>
              <div>
                <Dialog.Title className="text-[20px] font-bold text-brand-blue">
                  Scan QR code
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-[13px] text-[#333]">
                  Open your authenticator app and scan this code, then enter the 6-digit code below.
                </Dialog.Description>
              </div>

              <div className="flex justify-center">
                <QRCodeSVG value={totpData.uri} size={180} />
              </div>

              <div className="rounded-[8px] bg-[#f6f8fb] p-3 text-center">
                <p className="text-[11px] text-[#888]">Can&apos;t scan? Enter this key manually:</p>
                <p className="mt-1 font-mono text-[13px] font-semibold tracking-widest text-brand-blue break-all">
                  {totpData.secret}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-[#333]">Verification code</label>
                <Input
                  placeholder="6-digit code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="h-[46px] text-center tracking-widest"
                  maxLength={6}
                  autoFocus
                />
              </div>

              {error && <p className="text-[13px] text-destructive">{error}</p>}

              <Button
                size="lg"
                className="h-[48px] w-full"
                disabled={loading || code.length < 6}
                onClick={handleVerifyTotp}
              >
                {loading ? 'Verifying…' : 'Verify & enable'}
              </Button>
            </>
          )}

          {step === 'email-verify' && (
            <>
              <div>
                <Dialog.Title className="text-[20px] font-bold text-brand-blue">
                  Verify your email
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-[13px] text-[#333]">
                  A verification code was sent to your email. Enter it below to complete setup.
                </Dialog.Description>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-[#333]">Verification code</label>
                <Input
                  placeholder="6-digit code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="h-[46px] text-center tracking-widest"
                  maxLength={6}
                  autoFocus
                />
              </div>

              {error && <p className="text-[13px] text-destructive">{error}</p>}

              <Button
                size="lg"
                className="h-[48px] w-full"
                disabled={loading || code.length < 6}
                onClick={handleVerifyEmail}
              >
                {loading ? 'Verifying…' : 'Verify & enable'}
              </Button>
            </>
          )}

          {step === 'done' && (
            <>
              <Dialog.Title className="text-[20px] font-bold text-brand-blue">
                Two-factor authentication enabled
              </Dialog.Title>
              <p className="text-[14px] text-[#555]">
                Your account is now protected with two-factor authentication.
              </p>
              <Button size="lg" className="h-[48px] w-full" onClick={handleClose}>
                Done
              </Button>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
