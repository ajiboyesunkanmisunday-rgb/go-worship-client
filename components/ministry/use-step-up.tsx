'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { useState } from 'react';
import {
  StepUpMfaDialog,
  isStepUpChallenge,
  type StepUpMfaChallengeResponse,
} from '@/components/shared/step-up-mfa-dialog';

/**
 * Runs a change that the API may hold back until the administrator verifies it.
 * `onDone` runs only once the API has accepted the change. After a verification it
 * receives no result, because the API applies the held change itself. Request
 * errors are thrown to the caller. Render `stepUpDialog` on the screen.
 */
export function useStepUp() {
  const [pending, setPending] = useState<{
    challenge: StepUpMfaChallengeResponse;
    onVerified: () => void;
    onCancel?: () => void;
  } | null>(null);

  async function runWithStepUp<T>(change: () => Promise<T>, onDone: (result?: T) => void, onCancel?: () => void) {
    const result = await change();
    if (isStepUpChallenge(result)) setPending({ challenge: result, onVerified: () => onDone(), onCancel });
    else onDone(result);
  }

  const cancel = () => {
    pending?.onCancel?.();
    setPending(null);
  };

  // Wrapped in a Radix dialog so it stays usable above any other open modal.
  const stepUpDialog = pending && (
    <Dialog.Root open onOpenChange={(open) => { if (!open) cancel(); }}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onPointerDownOutside={(e) => e.preventDefault()}
          className="fixed inset-0 z-[9998]"
        >
          <Dialog.Title className="sr-only">Verify sensitive action</Dialog.Title>
          <StepUpMfaDialog
            key={pending.challenge.mfaSessionId}
            challenge={pending.challenge}
            onSuccess={() => {
              setPending(null);
              pending.onVerified();
            }}
            onClose={cancel}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );

  return { runWithStepUp, stepUpDialog };
}
