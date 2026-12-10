'use client';

import { useCallback, useEffect, useState } from 'react';
import { getCompletedGifts, type PaymentResponse } from '@/lib/api/customer';

export type CompletedGiftsState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; gifts: PaymentResponse[] };

export function useCompletedGifts() {
  const [state, setState] = useState<CompletedGiftsState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    getCompletedGifts()
      .then((gifts) => {
        if (live) setState({ status: 'ready', gifts });
      })
      .catch(() => {
        if (live) setState({ status: 'failed' });
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return { state, reload };
}
