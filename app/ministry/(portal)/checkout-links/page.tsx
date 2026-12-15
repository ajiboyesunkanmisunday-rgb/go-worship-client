'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import {
  createCheckoutLink,
  getDonationFunds,
  getTenantCampuses,
  type CheckoutLink,
  type DonationFund,
  type TenantCampus,
} from '@/lib/api/tenant';

const FIELD = 'h-[40px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] outline-none focus:border-brand-blue';

/**
 * Accepts the checkout and QR addresses only when they belong together: same
 * origin, no credentials or query string, and the QR path names the same token.
 */
function shareableAddresses(link: CheckoutLink | null): { checkoutUrl?: string; qrUrl?: string } {
  if (!link?.checkoutUrl || !link.qrCodeUrl) return {};
  try {
    const checkout = new URL(link.checkoutUrl, window.location.origin);
    const qr = new URL(link.qrCodeUrl, window.location.origin);
    const token = /^\/c\/([A-Za-z0-9_-]{16,128})$/.exec(checkout.pathname)?.[1];
    const originOk =
      checkout.origin === window.location.origin || (checkout.protocol === 'https:' && !checkout.port);
    const clean = (u: URL) => !u.username && !u.password && !u.search && !u.hash;
    if (
      token &&
      originOk &&
      qr.origin === checkout.origin &&
      clean(checkout) &&
      clean(qr) &&
      qr.pathname === `/api/v1/public/checkout/links/${token}/qr`
    ) {
      return { checkoutUrl: checkout.href, qrUrl: qr.href };
    }
  } catch {
    // An address that does not parse cannot be shown or shared.
  }
  return {};
}

export default function CheckoutLinksPage() {
  const [campuses, setCampuses] = useState<TenantCampus[]>([]);
  const [funds, setFunds] = useState<DonationFund[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<CheckoutLink | null>(null);
  const [qrBroken, setQrBroken] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  useEffect(() => {
    Promise.all([getTenantCampuses(), getDonationFunds()])
      .then(([c, f]) => {
        setCampuses(c.filter((campus) => campus.id && campus.active !== false));
        setFunds(f.filter((fund) => fund.status === 'ACTIVE' && fund.id));
      })
      .catch((e: unknown) => {
        if (isUnavailableError(e)) setUnavailable(true);
        else setLoadError(e instanceof Error ? e.message : 'Could not load campuses and funds.');
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const expiry = new Date(String(data.get('expiresAt')));
    if (!Number.isFinite(expiry.getTime()) || expiry.getTime() <= Date.now()) {
      toast.error('Choose an expiry time in the future.');
      return;
    }
    setBusy(true);
    try {
      await runWithStepUp(
        () => createCheckoutLink({
          campusId: String(data.get('campusId')),
          fundId: String(data.get('fundId')),
          allowedCurrency: String(data.get('currency')).trim().toUpperCase(),
          expiresAt: expiry.toISOString(),
        }),
        (created) => {
          if (!created?.checkoutUrl) {
            toast.error('The server did not return the link address. Create the link again.');
            return;
          }
          setQrBroken(false);
          setLink(created);
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not create the checkout link.');
    } finally {
      setBusy(false);
    }
  }

  const { checkoutUrl, qrUrl } = shareableAddresses(link);
  const missingSetup = !loading && !unavailable && !loadError && (campuses.length === 0 || funds.length === 0);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500">PAYMENTS & BILLING</p>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Checkout links</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Create a donation link and a printable QR code for a campus and fund.
        </p>
      </div>

      {unavailable && (
        <UnavailableNotice title="Checkout links are not available yet">
          The platform API running on this server does not include checkout links, so they cannot be created here.
        </UnavailableNotice>
      )}
      {loadError && <p role="alert" className="text-[13px] text-[#e53e3e]">{loadError}</p>}
      {loading && <p className="text-[13px] text-brand-gray-400">Loading…</p>}

      {!loading && !unavailable && !loadError && (
        <form onSubmit={(e) => void handleSubmit(e)} aria-busy={busy} className="grid grid-cols-1 gap-4 rounded-[14px] bg-white p-6 md:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Campus
            <select name="campusId" required defaultValue="" className={FIELD}>
              <option value="" disabled>Select a campus</option>
              {campuses.map((campus) => (
                <option key={campus.id} value={campus.id}>{campus.name ?? campus.id}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Fund
            <select name="fundId" required defaultValue="" className={FIELD}>
              <option value="" disabled>Select a fund</option>
              {funds.map((fund) => (
                <option key={fund.id} value={fund.id}>{fund.name ?? fund.id}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Currency code
            <input name="currency" placeholder="USD" pattern="[A-Za-z]{3}" maxLength={3} required className={FIELD} />
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Expires at (your local time)
            <input name="expiresAt" type="datetime-local" required className={FIELD} />
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={busy || missingSetup}
              className="h-[40px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {busy ? 'Creating…' : 'Create link and QR code'}
            </button>
            {missingSetup && (
              <p className="mt-2 text-[12px] text-brand-gray-500">A campus and an active fund are required first.</p>
            )}
          </div>
        </form>
      )}

      {link && checkoutUrl && (
        <section aria-label="Generated checkout link" className="flex flex-col gap-4 rounded-[14px] bg-white p-6">
          <SectionHeading>Donation checkout</SectionHeading>
          {qrUrl && !qrBroken ? (
            // The QR image is served by the API and cannot go through next/image.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrUrl} alt="QR code for the donation checkout" width={240} height={240} onError={() => setQrBroken(true)} />
          ) : (
            <p role="status" className="text-[13px] text-brand-gray-500">The QR image is unavailable. Use the link below.</p>
          )}
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Shareable link
            <input value={checkoutUrl} readOnly onFocus={(e) => e.currentTarget.select()} className={FIELD} />
          </label>
          <div className="flex flex-wrap gap-3">
            <a href={checkoutUrl} target="_blank" rel="noopener noreferrer" className="rounded-[8px] bg-brand-blue px-4 py-2 text-[13px] font-medium text-white no-underline">
              Open checkout link
            </a>
            {qrUrl && !qrBroken && (
              <a href={qrUrl} target="_blank" rel="noopener noreferrer" className="rounded-[8px] border border-[#ddd] px-4 py-2 text-[13px] font-medium no-underline">
                Open QR image
              </a>
            )}
          </div>
        </section>
      )}
      {stepUpDialog}
    </div>
  );
}
