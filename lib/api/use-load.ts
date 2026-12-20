import { useCallback, useEffect, useState } from 'react';
import { useAfterPopup } from '@/lib/popup-closed';

export type Load<T> = {
  data: T | undefined;
  loading: boolean;
  failed: boolean;
  reload: () => void;
};

/**
 * Runs `load` on mount and again on `reload`. `load` must keep the same identity
 * between renders. `data` stays undefined after a failure, so a screen cannot
 * mistake it for an empty result.
 */
export function useLoad<T>(load: () => Promise<T>): Load<T> {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ attempt: number; data?: T; failed: boolean }>();

  useEffect(() => {
    let active = true;
    load().then(
      (data) => {
        if (active) setResult({ attempt, data, failed: false });
      },
      () => {
        if (active) setResult({ attempt, failed: true });
      }
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  // Fetches again in place, so the list keeps its page and filters.
  const refresh = useCallback(() => {
    load().then(
      (data) => setResult((current) => current && { attempt: current.attempt, data, failed: false }),
      () => setResult((current) => current && { attempt: current.attempt, failed: true })
    );
  }, [load]);
  useAfterPopup(refresh);
  const loading = result?.attempt !== attempt;

  return { data: result?.data, loading, failed: !loading && result?.failed === true, reload };
}
