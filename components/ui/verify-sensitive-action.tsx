'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

export type VerifySensitiveActionProps = {
  open: boolean;
  onOpenChange(v: boolean): void;
  /**
   * Called when the user submits the code. The resolver should call the
   * sensitive action with the provided code and throw on failure so the
   * modal can show the error.
   */
  onVerify(code: string): Promise<void>;
  /** Short label for what is being verified, e.g. "Verify DNS" */
  actionLabel?: string;
};

/** TOTP step-up modal shown before all sensitive mutations. */
export function VerifySensitiveAction({
  open,
  onOpenChange,
  onVerify,
  actionLabel,
}: VerifySensitiveActionProps) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleClose() {
    if (busy) return;
    setCode('');
    setError(null);
    onOpenChange(false);
  }

  async function handleVerify() {
    if (busy || code.length < 6) return;
    setBusy(true);
    setError(null);
    try {
      await onVerify(code);
      setCode('');
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[90%] max-w-[440px] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-[16px] bg-white px-7 py-7 shadow-xl data-[state=open]:animate-in data-[state=open]:zoom-in-95">
          <Dialog.Close
            onClick={handleClose}
            className="absolute top-5 right-5 flex size-7 items-center justify-center rounded-full border border-[#ededed] text-[#666] transition-opacity hover:opacity-70"
          >
            <X className="size-4" />
            <span className="sr-only">Close</span>
          </Dialog.Close>

          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
              <ShieldCheck className="size-5 text-brand-blue" />
            </div>
            <div>
              <Dialog.Title className="text-[18px] font-bold text-[#111]">
                Verify sensitive action
              </Dialog.Title>
              {actionLabel && (
                <p className="text-[12px] text-brand-gray-500">{actionLabel}</p>
              )}
            </div>
          </div>

          <Dialog.Description className="text-[14px] leading-relaxed text-brand-gray-600">
            Verify this action with your enrolled authentication method. Your changes are
            preserved while you complete verification.
          </Dialog.Description>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-[#333]">Verification method</label>
            <select
              className="h-[44px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[14px] text-[#333] focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
              defaultValue="totp"
              disabled
            >
              <option value="totp">TOTP (Authenticator app)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-[#333]">Verification code</label>
            <p className="text-[13px] text-brand-gray-500">Enter the code from your authenticator.</p>
            <Input
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="h-[46px] text-center tracking-[0.3em] text-[18px]"
              maxLength={6}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-[8px] bg-[#fff4f4] px-3 py-2.5 text-[13px] text-[#dc2626]">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2.5">
            <Button
              size="lg"
              className="h-[48px] w-full"
              disabled={busy || code.length < 6}
              onClick={handleVerify}
            >
              {busy ? 'Verifying…' : 'Verify and continue'}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-[48px] w-full"
              disabled={busy}
              onClick={() => {
                setCode('');
                setError(null);
              }}
            >
              Request a new code
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="h-[44px] w-full text-brand-gray-500"
              disabled={busy}
              onClick={handleClose}
            >
              Cancel
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
