'use client';

/**
 * Step-up MFA dialog for sensitive actions (provisioning, etc.).
 *
 * When a write returns 200 ok:false code:"MFA_REQUIRED" the caller:
 *  1. Detects it with `isStepUpChallenge(data)`
 *  2. Renders <StepUpMfaDialog challenge={...} onSuccess={reloadData} onClose={...} />
 *
 * This dialog shows a TOTP/OTP input, calls stepUpBeginMfa then stepUpVerifyMfa
 * (via /bff/gw — authenticated). The backend links the pending action to the
 * mfaSessionId and commits it when verify succeeds, so verify carries only
 * {mfaSessionId, method, code} plus the tokenId that begin returns for OTP methods.
 */

import { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { toast } from 'sonner';
import { FormAlert } from '@/components/ui/form-alert';
import { isActionNotApplied, isWrongCode } from '@/lib/api/wrong-code';
import { Button } from '@/components/ui/button';
import {
  stepUpBeginMfa,
  stepUpVerifyMfa,
  type StepUpMfaChallengeResponse,
  type StepUpVerifyResponse,
} from '@/lib/api/auth';
import { openingMethod, rememberedDefaultMethod, sentCodeId } from '@/lib/sign-in-method';
import { getPasskey, passkeyError, passkeyOptions } from '@/lib/passkey';
import { ApiError } from '@/lib/api/client';

type Props = {
  challenge: StepUpMfaChallengeResponse;
  /** Receives the verify response, which carries the result of the action that was waiting. */
  onSuccess(outcome?: StepUpVerifyResponse): void;
  onClose(): void;
  onError?: (message: string) => void;
};

const METHOD_LABELS: Record<string, string> = {
  TOTP: 'Authenticator app',
  OTP_EMAIL: 'Email code',
  OTP_SMS: 'SMS code',
  PASSKEY: 'Passkey',
};

export function StepUpMfaDialog({ challenge, onSuccess, onClose, onError }: Props) {
  const methods = challenge.allowedMethods ?? ['TOTP'];
  const [method, setMethod] = useState(() => openingMethod(methods, rememberedDefaultMethod()));
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tokenId, setTokenId] = useState('');
  // A verification session can be used once; after any server answer other than
  // a rejected code, retrying with the same session only returns 401.
  const [sessionSpent, setSessionSpent] = useState(false);
  const hasBegun = useRef(false);
  const codeInput = useRef<HTMLInputElement>(null);

  const begin = async (selected: string) => {
    setError(null);
    setCode('');
    setTokenId('');
    // A passkey is asked for when the button is pressed; nothing is sent ahead.
    if (selected === 'PASSKEY') return;
    try {
      const response = await stepUpBeginMfa({ mfaSessionId: challenge.mfaSessionId, method: selected });
      const nextToken = sentCodeId(response);
      if (selected !== 'TOTP' && !nextToken) {
        setError('The verification code could not be sent. Request a new code.');
        return;
      }
      setTokenId(nextToken);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start verification');
    }
  };

  useEffect(() => {
    if (hasBegun.current) return;
    hasBegun.current = true;
    void begin(method);
  // challenge.mfaSessionId and the initial method are stable for this dialog's lifetime
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRequestNew = async () => {
    setRequesting(true);
    await begin(method);
    setRequesting(false);
  };

  const handleMethodChange = (next: string) => {
    setMethod(next);
    void begin(next);
  };

  const passkey = method === 'PASSKEY';

  const passkeyProof = async () => {
    const started = await stepUpBeginMfa({ mfaSessionId: challenge.mfaSessionId, method });
    return { passkeyJson: await getPasskey(passkeyOptions(started)) };
  };

  const handleVerify = async () => {
    if (!passkey && code.length < 6) return;
    setError(null);
    setBusy(true);
    try {
      const outcome = await stepUpVerifyMfa({
        mfaSessionId: challenge.mfaSessionId,
        method,
        ...(passkey ? await passkeyProof() : { code, ...(tokenId ? { tokenId } : {}) }),
      });
      if (outcome?.ok === false || outcome?.verified === false) {
        setError(outcome.message ?? 'Verification failed.');
        return;
      }
      toast.success('Action confirmed');
      onSuccess(outcome);
    } catch (e) {
      if (!(e instanceof ApiError)) {
        setError(passkey ? passkeyError(e) : e instanceof Error ? e.message : 'Invalid code');
      } else if (isWrongCode(e.status, e.body)) {
        setError('That code is not correct. Enter the newest code, or request a new one.');
      } else if (e.status === 409) {
        setSessionSpent(true);
        const msg = (e.body as Record<string, string> | null)?.message ?? '';
        if (onError) {
          onError(msg || 'ILLEGAL_STATE');
        } else if (isActionNotApplied(msg)) {
          setError('Your code was accepted, but the server could not apply the change. Nothing was saved. Close this dialog and check the details you entered.');
        } else {
          setError(msg || 'The action could not be completed. Close this dialog and try again.');
        }
      } else if (e.status === 401) {
        setSessionSpent(true);
        setError('This verification has expired or was already used. Close this dialog and start the action again.');
      } else if (e.status === 400) {
        const msg = (e.body as Record<string, string> | null)?.message ?? '';
        if (isActionNotApplied(msg)) {
          setSessionSpent(true);
          setError('Your code was accepted, but the server could not apply the change. Nothing was saved. Close this dialog and try again later.');
        } else {
          setError(
            msg
              ? `The code was not accepted: ${msg}. Wait for a new code, then try again.`
              : 'The code was not accepted. Wait for a new code, then try again.'
          );
        }
      } else if (e.status >= 500) {
        setSessionSpent(true);
        setError('The server could not complete this action. Nothing was saved. Close this dialog and try again later.');
      } else {
        setError(e.message);
      }
    } finally {
      setBusy(false);
    }
  };

  // A Radix dialog, so that it stays clickable when another dialog or drawer is open under it.
  return (
    <Dialog.Root open onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[9998] bg-black/40 backdrop-blur-sm" />
        <Dialog.Content
          onInteractOutside={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            codeInput.current?.focus();
          }}
          className="fixed top-1/2 left-1/2 z-[9999] flex max-h-[90dvh] w-[calc(100%-32px)] max-w-[420px] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-[20px] bg-white p-8 shadow-xl"
        >
          <div>
            <Dialog.Title className="text-[20px] font-bold">Verify sensitive action</Dialog.Title>
            <Dialog.Description className="mt-1.5 text-[13px] text-[#666]">
              Verify this action with your enrolled authentication method. Your form stays open.
            </Dialog.Description>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="field-label">Verification method</label>
              <select
                value={method}
                onChange={(e) => handleMethodChange(e.target.value)}
                className="field-control"
              >
                {methods.map((m) => (
                  <option key={m} value={m}>{METHOD_LABELS[m] ?? m}</option>
                ))}
              </select>
            </div>

            {!passkey && (
              <div className="flex flex-col gap-1.5">
                <label className="field-label">
                  {method === 'TOTP' ? 'Enter the code from your authenticator.' : 'Enter the code sent to you.'}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  data-large-text
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Verification code"
                  className="h-10 rounded-[8px] border border-[#d0d0d0] px-4 text-[22px] font-bold tracking-[0.3em] text-center outline-none focus:border-brand-blue"
                  ref={codeInput}
                />
              </div>
            )}
          </div>

          {error && <FormAlert variant="error">{error}</FormAlert>}

          <div className="flex flex-col gap-2">
            <Button
              className="w-full"
              disabled={busy || sessionSpent || (!passkey && code.length < 6)}
              onClick={handleVerify}
            >
              {busy ? 'Verifying…' : passkey ? 'Use your passkey' : 'Verify and continue'}
            </Button>
            {!passkey && (
              <Button
                variant="outline"
                className="w-full"
                disabled={busy || requesting || sessionSpent}
                onClick={() => void handleRequestNew()}
              >
                {requesting ? 'Requesting…' : 'Request a new code'}
              </Button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="mt-1 text-[13px] text-[#888] hover:text-[#333] disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Convenience: extract the step-up challenge from a provisioning response and
 * render the dialog. Returns null if no challenge is present.
 *
 * Usage:
 *   const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);
 *   // on provisioning response: if (isStepUpChallenge(data)) setChallenge(data);
 *   return challenge && <StepUpMfaDialog challenge={challenge} onSuccess={reload} onClose={() => setChallenge(null)} />;
 */
export { isStepUpChallenge } from '@/lib/api/auth';
export type { StepUpMfaChallengeResponse } from '@/lib/api/auth';
