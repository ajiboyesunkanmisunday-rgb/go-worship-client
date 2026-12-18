'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  readFormDraft,
  removeFormDraft,
  writeFormDraft,
  type FormDraftRecord,
} from '@/lib/form-draft';

const SAVE_DELAY_MS = 600;

type Phase = 'checking' | 'asking' | 'saving' | 'closed';

/**
 * Keeps what a person has typed in a form for the rest of the browser tab session, and offers
 * it back after a reload, a lost connection or an expired sign-in. Pass a null key to turn it off.
 */
export function useFormDraft<T>(key: string | null, value: T, apply: (value: T) => void) {
  const initial = useRef(JSON.stringify(value));
  const [phase, setPhase] = useState<Phase>('checking');
  const [pending, setPending] = useState<FormDraftRecord<T> | null>(null);

  useEffect(() => {
    if (!key) return;
    const stored = readFormDraft<T>(window.sessionStorage, key);
    if (stored && JSON.stringify(stored.value) !== initial.current) {
      setPending(stored);
      setPhase('asking');
    } else {
      setPhase('saving');
    }
  }, [key]);

  const serialized = JSON.stringify(value);
  useEffect(() => {
    if (!key || phase !== 'saving') return;
    if (serialized === initial.current) {
      removeFormDraft(window.sessionStorage, key);
      return;
    }
    const timer = window.setTimeout(() => writeFormDraft(window.sessionStorage, key, value), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [key, phase, serialized, value]);

  const restore = useCallback(() => {
    if (pending) apply(pending.value);
    setPending(null);
    setPhase('saving');
  }, [apply, pending]);

  const discard = useCallback(() => {
    if (key) removeFormDraft(window.sessionStorage, key);
    setPending(null);
    setPhase('saving');
  }, [key]);

  /** Call once the form has been saved so the draft is not offered again. */
  const clear = useCallback(() => {
    if (key) removeFormDraft(window.sessionStorage, key);
    setPhase('closed');
  }, [key]);

  return { pending, restore, discard, clear };
}

export function DraftNotice({ pending, onRestore, onDiscard }: {
  pending: FormDraftRecord<unknown> | null;
  onRestore: () => void;
  onDiscard: () => void;
}) {
  if (!pending) return null;
  const time = new Date(pending.savedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-brand-blue/30 bg-brand-blue/5 px-4 py-3"
    >
      <p className="text-[13px] text-[#1a1a1a]">You have unsaved changes from {time}. Restore them?</p>
      <div className="flex gap-2">
        <button type="button" className="tool-button" onClick={onDiscard}>
          Discard
        </button>
        <Button type="button" size="sm" onClick={onRestore}>
          Restore
        </Button>
      </div>
    </div>
  );
}
