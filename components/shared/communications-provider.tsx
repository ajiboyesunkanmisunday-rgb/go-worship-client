'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  getInAppSummary,
  streamInAppCommunications,
  type InAppCommunicationSummary,
} from '@/lib/api/auth';

type StreamStatus = 'connecting' | 'live' | 'reconnecting' | 'offline';

type CommunicationContextValue = {
  summary: InAppCommunicationSummary;
  refresh: () => Promise<void>;
  status: StreamStatus;
};

const EMPTY_SUMMARY: InAppCommunicationSummary = {
  unreadMessages: 0,
  unreadNotifications: 0,
  unreadChats: 0,
  totalUnread: 0,
};

const CommunicationContext = createContext<CommunicationContextValue>({
  summary: EMPTY_SUMMARY,
  refresh: async () => undefined,
  status: 'offline',
});

const REFRESH_COOLDOWN_MS = 10_000;

export function CommunicationProvider({ children }: { children: ReactNode }) {
  const [summary, setSummary] = useState<InAppCommunicationSummary>(EMPTY_SUMMARY);
  const [status, setStatus] = useState<StreamStatus>('connecting');
  const latestSummary = useRef(summary);
  latestSummary.current = summary;
  const lastRefreshedAt = useRef(0);

  const refresh = useCallback(async () => {
    const now = Date.now();
    if (now - lastRefreshedAt.current < REFRESH_COOLDOWN_MS) return;
    lastRefreshedAt.current = now;
    try {
      const next = await getInAppSummary();
      setSummary(next);
    } catch {
      // Keep existing summary on failure
    }
  }, []);

  useEffect(() => {
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;
    let abortCtrl: AbortController | null = null;
    let attempts = 0;
    let mounted = true;

    const connect = () => {
      if (!mounted) return;
      setStatus(attempts > 0 ? 'reconnecting' : 'connecting');
      if (attempts === 0) void refresh();

      abortCtrl = new AbortController();
      const connectStart = Date.now();

      streamInAppCommunications(
        abortCtrl.signal,
        () => {
          if (!mounted) return;
          void refresh();
          window.dispatchEvent(new CustomEvent('gw:communication'));
        },
        () => {
          if (!mounted) return;
          attempts = 0;
          setStatus('live');
        }
      )
        .then(() => { /* stream ended cleanly */ })
        .catch(() => {
          if (!mounted) return;
          const elapsed = Date.now() - connectStart;
          if (elapsed < 500 && attempts >= 2) {
            setStatus('offline');
            return;
          }
          setStatus('reconnecting');
          const delay = Math.min(30000, 1000 * 2 ** Math.min(attempts++, 5));
          retryTimeout = setTimeout(connect, delay);
        });
    };

    const online = () => {
      abortCtrl?.abort();
      if (retryTimeout) clearTimeout(retryTimeout);
      connect();
    };
    const offline = () => {
      abortCtrl?.abort();
      setStatus('offline');
    };

    window.addEventListener('online', online);
    window.addEventListener('offline', offline);

    connect();

    // Reconcile every 30s in case SSE events are missed
    const poll = setInterval(() => {
      if (navigator.onLine) void refresh();
    }, 30000);

    return () => {
      mounted = false;
      abortCtrl?.abort();
      if (retryTimeout) clearTimeout(retryTimeout);
      clearInterval(poll);
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
    };
  }, [refresh]);

  return (
    <CommunicationContext.Provider value={{ summary, refresh, status }}>
      {children}
    </CommunicationContext.Provider>
  );
}

export const useCommunications = () => useContext(CommunicationContext);
