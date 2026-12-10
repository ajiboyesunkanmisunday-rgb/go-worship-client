'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { api } from '@/lib/api/client';

type CollectJs = NonNullable<Window['CollectJS']>;

type Configuration = { publicKey: string; scriptUrl?: string; checkoutUrl?: string };

/** The only script address accepted for the hosted card fields. */
const COLLECT_JS_URL = 'https://leadremit.transactiongateway.com/token/Collect.js';
const TOKEN_REQUEST_TIMEOUT_MS = 25000;
const FIELDS_TIMEOUT_MS = 20000;

let loadedKey = '';
let loading: Promise<CollectJs> | undefined;

function loadCollectJs(publicKey: string): Promise<CollectJs> {
  if (!/^[A-Za-z0-9_-]{6,255}$/.test(publicKey)) {
    return Promise.reject(new Error('The tokenization key is unavailable.'));
  }
  if (loadedKey === publicKey && loading) return loading;
  document.querySelector('script[data-go-worship-collectjs]')?.remove();
  window.CollectJS = undefined;
  loadedKey = publicKey;
  loading = new Promise<CollectJs>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = COLLECT_JS_URL;
    script.dataset.goWorshipCollectjs = 'true';
    script.setAttribute('data-tokenization-key', publicKey);
    script.setAttribute('data-variant', 'inline');
    script.onload = () =>
      window.CollectJS ? resolve(window.CollectJS) : reject(new Error('Secure card fields did not initialize.'));
    script.onerror = () => {
      loading = undefined;
      reject(new Error('Secure card fields could not load. Refresh and try again.'));
    };
    document.head.append(script);
  });
  return loading;
}

const FIELD_BOX = 'h-[44px] rounded-[8px] border border-[#ddd] bg-white px-2';
const LABEL = 'flex flex-col gap-1.5 text-[12px] font-medium text-[#333]';

/**
 * Card entry in the payment provider's hosted fields. The card number and
 * security code never reach this page; only a one-time token does.
 */
export function CollectJsForm({
  configurationUrl,
  submitToken,
  label,
  consentLabel,
  onComplete,
}: {
  configurationUrl: string;
  submitToken: (token: string) => Promise<void>;
  label: string;
  consentLabel: string;
  onComplete?: () => void;
}) {
  const id = useId().replaceAll(':', '').replaceAll('_', '');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [complete, setComplete] = useState(false);
  const [message, setMessage] = useState('');
  const collect = useRef<CollectJs | undefined>(undefined);
  const requesting = useRef(false);
  const submitted = useRef(false);
  const submitRef = useRef(submitToken);
  const completeRef = useRef(onComplete);

  useEffect(() => {
    submitRef.current = submitToken;
    completeRef.current = onComplete;
  });

  useEffect(() => {
    let live = true;
    let timeout: number | undefined;

    async function start() {
      const config = await api.get<Configuration>(configurationUrl);
      if ((config.scriptUrl || config.checkoutUrl) !== COLLECT_JS_URL) throw new Error('Unapproved payment script.');
      const provider = await loadCollectJs(config.publicKey);
      if (!live) return;
      collect.current = provider;
      provider.configure({
        variant: 'inline',
        paymentType: 'cc',
        paymentSelector: `#collect-trigger-${id}`,
        fields: {
          ccnumber: { selector: `#ccnumber-${id}`, title: 'Card number', placeholder: 'Card number' },
          ccexp: { selector: `#ccexp-${id}`, title: 'Expiry date', placeholder: 'MM / YY' },
          cvv: { selector: `#cvv-${id}`, title: 'Security code', placeholder: 'CVV' },
        },
        fieldsAvailableCallback: () => {
          if (timeout) window.clearTimeout(timeout);
          if (live) setReady(true);
        },
        validationCallback: (_field: string, valid: boolean, text: string) => {
          if (!live || valid) return;
          setMessage(text || 'Check your card details.');
          if (!submitted.current) {
            requesting.current = false;
            setBusy(false);
          }
        },
        callback: async (result: { token?: string }) => {
          if (!live || submitted.current || !requesting.current) return;
          if (!result.token) {
            requesting.current = false;
            setBusy(false);
            setMessage('Card details could not be verified.');
            return;
          }
          submitted.current = true;
          try {
            await submitRef.current(result.token);
            if (!live) return;
            setComplete(true);
            setMessage('Your payment method was saved securely.');
            completeRef.current?.();
          } catch (e) {
            if (live) {
              setComplete(true);
              setMessage(e instanceof Error ? e.message : 'We could not confirm the result. Check your saved cards before trying again.');
            }
          } finally {
            if (live) setBusy(false);
          }
        },
      });
      timeout = window.setTimeout(() => {
        if (live) setMessage('If the secure fields have not loaded, refresh this page or contact support.');
      }, FIELDS_TIMEOUT_MS);
    }

    start().catch((e: unknown) => {
      if (live) setMessage(e instanceof Error ? e.message : 'Card entry is unavailable.');
    });
    return () => {
      live = false;
      if (timeout) window.clearTimeout(timeout);
    };
  }, [configurationUrl, id]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || requesting.current || submitted.current || !consent) return;
    requesting.current = true;
    setBusy(true);
    setMessage('Verifying your card details…');
    collect.current?.startPaymentRequest();
    window.setTimeout(() => {
      if (!submitted.current && requesting.current) {
        requesting.current = false;
        setBusy(false);
        setMessage('Card verification timed out. Check your details and try again.');
      }
    }, TOKEN_REQUEST_TIMEOUT_MS);
  }

  return (
    <form onSubmit={submit} aria-busy={busy} className="flex flex-col gap-4">
      {!complete && (
        <>
          <label className={LABEL}>
            Card number
            <div id={`ccnumber-${id}`} className={FIELD_BOX} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={LABEL}>
              Expiry date
              <div id={`ccexp-${id}`} className={FIELD_BOX} />
            </label>
            <label className={LABEL}>
              Security code
              <div id={`cvv-${id}`} className={FIELD_BOX} />
            </label>
          </div>
          <label className="flex items-start gap-2 text-[12px]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            <span>{consentLabel}</span>
          </label>
          <button id={`collect-trigger-${id}`} type="button" hidden aria-hidden="true" tabIndex={-1} />
          <button
            type="submit"
            disabled={!ready || busy || !consent}
            className="h-[44px] rounded-[8px] bg-brand-blue text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Processing…' : label}
          </button>
        </>
      )}
      {message && <p role="status" className="text-[13px]">{message}</p>}
      <p className="text-[11px] text-brand-gray-500">
        The card number and security code are entered in the payment provider’s secure fields. Go Worship keeps a
        provider reference, not the full card number or security code.
      </p>
    </form>
  );
}
