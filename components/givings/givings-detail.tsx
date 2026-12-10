'use client';

import { useMemo, useState, useEffect } from 'react';
import { SheetPage } from '../ui/sheet-page';
import { ChurchLetterhead } from '@/components/shared/church-letterhead';
import type { SiteBranding } from '@/lib/api/bootstrap';
import { cn } from '@/lib/utils';
import { getCustomerPaymentById, getDonationFundNames, type PaymentResponse } from '@/lib/api/customer';
import { formatGift, giftDate, giftStatus, giftType, paymentMethodName } from './giving-format';

type Props = {
  isIntercepted?: boolean;
  id: string;
  branding?: SiteBranding;
};

type LoadState = 'loading' | 'ready' | 'failed';

export function GivingsDetail({ isIntercepted = false, id, branding }: Props) {
  const returnUrl = useMemo(
    () => (isIntercepted ? undefined : '/dashboard/givings'),
    [isIntercepted]
  );
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [fund, setFund] = useState('—');
  const [loadState, setLoadState] = useState<LoadState>('loading');

  useEffect(() => {
    let live = true;
    getCustomerPaymentById(id)
      .then((value) => {
        if (!live) return;
        setPayment(value);
        setLoadState('ready');
        getDonationFundNames()
          .then((names) => {
            if (live) setFund(names.get(value.businessReferenceId ?? '') ?? '—');
          })
          .catch(() => {});
      })
      .catch(() => {
        if (live) setLoadState('failed');
      });
    return () => {
      live = false;
    };
  }, [id]);

  const amount = formatGift(payment?.amount, payment?.currency);
  const date = payment ? giftDate(payment) : null;
  const dateStr = date
    ? date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : '—';
  const status = giftStatus(payment?.status);
  const statusColor = status === 'Successful' ? '#22A45D' : '#ff8d28';
  const details = [
    ['Donation Date', dateStr],
    ['Amount Given', amount],
    ['Fund/Campaign', fund],
    ['Donation Type', giftType(payment?.source)],
    ['Payment Method', paymentMethodName(payment?.gatewayType)],
    ['Transaction ID', payment?.paymentReference ?? payment?.id ?? '—'],
  ];

  return (
    <SheetPage className="w-full max-w-[665px]! gap-0" backLink={returnUrl}>
      <div className="w-full h-full overflow-y-auto flex flex-col justify-between items-center gap-4">
        <div
          className={cn(
            'w-full h-fit flex flex-col justify-between items-center gap-8',
            'px-6 pt-[50px] md:pt-[80px] md:px-[60px] pb-6'
          )}
        >
          <ChurchLetterhead branding={branding} showContact />

          {loadState === 'loading' && (
            <p role="status" className="py-10 text-brand-gray-500">Loading your receipt…</p>
          )}
          {loadState === 'failed' && (
            <p role="alert" className="py-10 text-center text-[#e53e3e]">
              This receipt could not be loaded. Close it and open it again from your giving history.
            </p>
          )}

          {loadState === 'ready' && (
          <>
          <div className="w-full flex flex-col justify-start items-end">
            <span className="text-brand-blue font-bold md:text-[18px]">
              Donor Information
            </span>
            <span>{payment?.payerName || '—'}</span>
            {payment?.payerEmail && (
              <a href={`mailto:${payment.payerEmail}`}>{payment.payerEmail}</a>
            )}
          </div>

          <div className="w-full border-y border-[#8C8C8C] py-2">
            <span className="font-bold text-brand-blue md:text-[18px]">
              Giving Receipt
            </span>
          </div>

          <div className="w-full flex flex-col justify-start items-start gap-4">
            {details.map(([label, value]) => (
              <div key={label} className="w-full flex justify-between items-center gap-4">
                <span>{label}</span>
                <span className="text-right">{value}</span>
              </div>
            ))}

            <div className="w-full flex justify-between items-center gap-4">
              <span>Status</span>
              <span className="flex items-center gap-2 text-right">
                <span className="size-2 rounded-full" style={{ backgroundColor: statusColor }} />
                {status}
              </span>
            </div>
          </div>

          <div className="w-full flex flex-col justify-start items-start gap-4">
            <div className="bg-[#EDF3FF] w-full h-[41.5px] md:h-[60px] p-4 md:p-6 flex justify-between items-center gap-4">
              <span className="font-bold text-brand-blue md:text-[18px] leading-[100%] tracking-[0%]">
                Subtotal:
              </span>
              <span className="font-bold leading-[100%] tracking-[0%] text-[18px]">
                {amount}
              </span>
            </div>
          </div>
          </>
          )}

          <p className="w-full max-w-[339px] text-[14px] text-center font-light leading-[100%] tracking-[0%]">
            Thank you for your generous giving. Your support helps us continue
            our mission and outreach.
          </p>
        </div>

        <div
          className={cn(
            'bg-[#333333] w-full min-h-[60px] py-6',
            'flex flex-col justify-center items-center text-[12px] font-light text-white'
          )}
        >
          <span>Powered by Go-Worship Giving</span>
          <span>Thank you for supporting the ministry</span>
        </div>
      </div>
    </SheetPage>
  );
}
