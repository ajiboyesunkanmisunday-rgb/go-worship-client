'use client';

import { useCallback, useRef, useState } from 'react';
import { PaymentOutcome } from '@/components/checkout/payment-status';
import { LoadError } from '@/components/shared/load-error';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  chooseIntegration,
  createLinkDonation,
  getCheckoutConfig,
  getPaymentLink,
  startCollectJs,
  submitDonationToken,
  type CheckoutConfig,
  type CheckoutSessionResponse,
  type PaymentLink,
} from '@/lib/api/checkout';
import { ApiError } from '@/lib/api/client';
import { useLoad } from '@/lib/api/use-load';

const TOKEN = /^[A-Za-z0-9_-]{16,128}$/;

type Link =
  | { state: 'open'; link: Required<Pick<PaymentLink, 'campusId' | 'fundId' | 'allowedCurrency'>>; config: CheckoutConfig }
  | { state: 'closed'; reason: string };

/** A refusal from the API is final; only a server or network failure is worth retrying. */
async function openLink(token: string): Promise<Link> {
  const closed = (reason: string): Link => ({ state: 'closed', reason });
  if (!TOKEN.test(token)) return closed('This payment link is not complete. Ask your church to send it again.');
  try {
    const link = await getPaymentLink(token);
    if (link.status !== 'ACTIVE') return closed('This payment link is no longer active. Ask your church for a new one.');
    const { campusId, fundId, allowedCurrency } = link;
    if (!campusId || !fundId || !allowedCurrency) return closed('This payment link is not complete.');
    return { state: 'open', link: { campusId, fundId, allowedCurrency }, config: await getCheckoutConfig() };
  } catch (e) {
    if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
      return closed('This payment link cannot take gifts. Ask your church to check it.');
    }
    throw e;
  }
}

const LABEL = 'flex w-full flex-col gap-1.5 text-[14px] font-medium';

export function PaymentLinkGiving({ token }: { token: string }) {
  const opened = useLoad(useCallback(() => openLink(token), [token]));
  const [gift, setGift] = useState({ amount: '', donorName: '', donorEmail: '' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CheckoutSessionResponse>();
  // A retry of the same gift reuses its key, so it cannot be charged twice.
  const attempt = useRef({ gift: '', key: '' });

  if (opened.failed) {
    return <LoadError message="The payment page could not be loaded." onRetry={opened.reload} />;
  }
  if (!opened.data) {
    return <p role="status" className="text-[13px] text-[#5b5757]">Loading…</p>;
  }
  if (opened.data.state === 'closed') {
    return <UnavailableNotice title="This payment link cannot be used">{opened.data.reason}</UnavailableNotice>;
  }
  const { link, config } = opened.data;

  if (result) {
    const received = result.paymentStatus === 'SUCCEEDED';
    return (
      <PaymentOutcome
        tone={received ? 'success' : 'waiting'}
        title={received ? 'Payment successful' : 'Payment not confirmed yet'}
        detail={received ? 'Thank you for your gift.' : 'Check your email for a receipt before paying again.'}
        reference={result.paymentReference}
      />
    );
  }

  const give = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const integrationType = chooseIntegration(config);
      const request = {
        checkoutLinkToken: token,
        campusId: link.campusId,
        fundId: link.fundId,
        currency: link.allowedCurrency,
        amount: Number(gift.amount),
        donorName: gift.donorName.trim(),
        donorEmail: gift.donorEmail.trim(),
        integrationType,
        redirectPreference: 'PAYMENT_STATUS' as const,
      };
      const signature = JSON.stringify(request);
      if (attempt.current.gift !== signature) attempt.current = { gift: signature, key: crypto.randomUUID() };
      let session = await createLinkDonation({ ...request, idempotencyKey: attempt.current.key });

      const awaitingCard = session.paymentStatus === 'PENDING' || session.paymentStatus === 'REQUIRES_ACTION';
      if (integrationType === 'COLLECT_JS' && awaitingCard) {
        if (!session.paymentReference || !config.publicKey) {
          throw new Error('Card payment is not set up for this church yet.');
        }
        const paymentToken = await startCollectJs(config.publicKey);
        session = await submitDonationToken(session.paymentReference, paymentToken);
      }

      if (session.redirectUrl) window.location.assign(session.redirectUrl);
      else setResult(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The payment could not be started.');
    } finally {
      setSending(false);
    }
  };

  const change = (key: keyof typeof gift) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setGift((current) => ({ ...current, [key]: e.target.value }));

  return (
    <form
      onSubmit={(e) => void give(e)}
      className="mx-auto flex w-full max-w-[493px] flex-col items-center gap-5 rounded-[28px] bg-white px-6 py-8 lg:px-10 lg:py-10"
    >
      <h1 className="text-center text-[26px] font-bold leading-[1.15] text-[#1a1a1a] lg:text-[30px]">
        Give to {config.tenantDisplayName ?? 'your church'}
      </h1>
      <label className={LABEL}>
        Amount ({link.allowedCurrency})
        <Input
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          required
          value={gift.amount}
          onChange={change('amount')}
          className="h-[52px]"
        />
      </label>
      <label className={LABEL}>
        Full name
        <Input required maxLength={160} autoComplete="name" value={gift.donorName} onChange={change('donorName')} className="h-[52px]" />
      </label>
      <label className={LABEL}>
        Email address
        <Input
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          value={gift.donorEmail}
          onChange={change('donorEmail')}
          className="h-[52px]"
        />
      </label>
      {error && (
        <p role="alert" className="w-full rounded-[8px] bg-red-50 px-3 py-2 text-[13px] text-red-700">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={sending} className="h-[52px] w-full">
        {sending ? 'Processing…' : 'Continue to payment'}
      </Button>
      <p className="text-center text-[12px] text-[#5b5757]">
        Card details are entered in the payment provider’s secure window.
      </p>
    </form>
  );
}
