'use client';

import { getCheckoutSessionStatus, type PaymentStatusResponse } from '@/lib/api/checkout';
import { Check, Clock, X } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 20;

type Tone = 'success' | 'waiting' | 'failure';
type Outcome = { tone: Tone; title: string; detail: string };

const PROCESSING: Outcome = {
  tone: 'waiting',
  title: 'Payment processing',
  detail: 'The payment is not confirmed yet. Check your giving history before paying again.',
};

const OUTCOMES: Record<PaymentStatusResponse['status'], Outcome> = {
  PENDING: PROCESSING,
  PROCESSING,
  REQUIRES_ACTION: PROCESSING,
  AUTHORIZED: PROCESSING,
  SUCCEEDED: { tone: 'success', title: 'Payment successful', detail: 'Thank you for your gift.' },
  FAILED: { tone: 'failure', title: 'Payment failed', detail: 'Your gift did not go through.' },
  CANCELED: { tone: 'failure', title: 'Payment canceled', detail: 'Your gift was not completed.' },
  EXPIRED: {
    tone: 'failure',
    title: 'Checkout expired',
    detail: 'The payment page timed out. Start your gift again.',
  },
  REFUNDED: { tone: 'waiting', title: 'Payment refunded', detail: 'This gift has been refunded.' },
  PARTIALLY_REFUNDED: {
    tone: 'waiting',
    title: 'Payment partly refunded',
    detail: 'Part of this gift has been refunded.',
  },
};

const TONE_CLASS: Record<Tone, string> = {
  success: 'border-[#34a853] text-[#34a853]',
  waiting: 'border-[#b7791f] text-[#b7791f]',
  failure: 'border-[#c53030] text-[#c53030]',
};

const TONE_ICON = { success: Check, waiting: Clock, failure: X };

export function PaymentOutcome({
  tone,
  title,
  detail,
  reference,
}: Outcome & { reference?: string }) {
  const Icon = TONE_ICON[tone];
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-4 rounded-[28px] bg-white px-6 py-10 text-center lg:px-12 lg:py-14">
      <div className={`flex size-[72px] items-center justify-center rounded-full border-2 ${TONE_CLASS[tone]}`}>
        <Icon className="size-9" strokeWidth={2.5} aria-hidden />
      </div>
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-1">
        <h1 className="text-[22px] font-semibold text-[#1a1a1a]">{title}</h1>
        <p className="text-[14px] text-[#5b5757]">{detail}</p>
      </div>
      {reference && <p className="text-[13px] text-[#5b5757]">Reference: {reference}</p>}
      <div className="mt-4 flex w-full flex-col gap-3">
        <Link
          href="/dashboard/givings"
          className="flex h-[52px] w-full items-center justify-center rounded-[4px] bg-brand-blue text-[16px] font-semibold text-white no-underline"
        >
          View giving history
        </Link>
        <Link
          href="/checkout"
          className="flex h-[52px] w-full items-center justify-center rounded-[4px] border border-[#9b9b9b]/40 text-[16px] font-semibold text-[#1a1a1a] no-underline"
        >
          Back to giving
        </Link>
      </div>
    </div>
  );
}

/** Reports a payment as successful only when the API says the checkout session succeeded. */
export function PaymentStatus() {
  const params = useSearchParams();
  const token = params.get('token') ?? params.get('checkoutToken');
  const [result, setResult] = useState<PaymentStatusResponse | null>(null);
  const [unreachable, setUnreachable] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let polls = 0;
    const poll = async () => {
      try {
        const next = await getCheckoutSessionStatus(token);
        if (!active) return;
        setResult(next);
        polls += 1;
        if (OUTCOMES[next.status] === PROCESSING && polls < MAX_POLLS) {
          timer = setTimeout(poll, POLL_INTERVAL_MS);
        }
      } catch {
        if (active) setUnreachable(true);
      }
    };
    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [token]);

  if (!token || unreachable) {
    return (
      <PaymentOutcome
        tone="waiting"
        title="We cannot confirm this payment here"
        detail="Check your email for a receipt, or your giving history, before paying again."
      />
    );
  }

  const outcome = result ? OUTCOMES[result.status] : undefined;
  if (!outcome) {
    return (
      <PaymentOutcome
        tone="waiting"
        title="Checking your payment"
        detail="This takes a few seconds."
      />
    );
  }

  return (
    <PaymentOutcome
      {...outcome}
      detail={result?.failureMessage ?? outcome.detail}
      reference={result?.paymentReference}
    />
  );
}
