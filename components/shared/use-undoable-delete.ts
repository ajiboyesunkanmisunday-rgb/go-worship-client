import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

export const UNDO_WINDOW_MS = 6000;

type Pending = { timer: ReturnType<typeof setTimeout>; commit: () => void };

/**
 * Hides a row at once and offers Undo for a few seconds. The delete request is sent only when the
 * window ends, or immediately if the person leaves the page, so Undo never has to reverse
 * something the server already did. `commit` receives `restore`, which it calls when the server
 * or the verification step does not carry the delete out.
 */
export function useUndoableDelete() {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const pending = useRef(new Map<string, Pending>());

  const show = useCallback((id: string) => {
    setHidden((current) => {
      if (!current.has(id)) return current;
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  }, []);

  const remove = useCallback(
    (id: string, message: string, commit: (restore: () => void) => void | Promise<void>) => {
      setHidden((current) => new Set(current).add(id));
      const toastId = toast(message, {
        duration: UNDO_WINDOW_MS,
        action: {
          label: 'Undo',
          onClick: () => {
            const entry = pending.current.get(id);
            if (entry) clearTimeout(entry.timer);
            pending.current.delete(id);
            show(id);
          },
        },
      });
      const run = () => {
        pending.current.delete(id);
        toast.dismiss(toastId);
        void commit(() => show(id));
      };
      pending.current.set(id, { timer: setTimeout(run, UNDO_WINDOW_MS), commit: run });
    },
    [show]
  );

  useEffect(() => {
    const waiting = pending.current;
    return () => {
      for (const entry of [...waiting.values()]) {
        clearTimeout(entry.timer);
        entry.commit();
      }
    };
  }, []);

  return { hidden, remove };
}
