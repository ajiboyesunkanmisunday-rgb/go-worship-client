'use client';

/**
 * Member giving form — authenticated customer checkout via LeadRemit gateway.
 *
 * Live flow:
 *   GET  /customer/recurring-giving/options → the church's funds, campuses and currencies
 *   POST /customer/payments/donations       → CheckoutSessionResponse { requiresRedirect, redirectUrl }
 *   window.location.href = redirectUrl      → hosted payment page navigates away
 */

import { z } from 'zod';
import { SubmitHandler, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { SheetPage } from '../ui/sheet-page';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../ui/form';
import { Input } from '../ui/input';
import { NativeSelect, NativeSelectOption } from '../ui/native-select';
import { Button } from '../ui/button';
import { getCheckoutConfig, chooseIntegration, startCollectJs, type CheckoutConfig } from '@/lib/api/checkout';
import { ApiError } from '@/lib/api/client';
import {
  createCustomerDonation,
  exchangeCustomerCollectJsToken,
  getRecurringGivingOptions,
  type RecurringGivingOptions,
} from '@/lib/api/customer';

const schema = z.object({
  fullName: z.string().optional(),
  email: z.email({ message: 'Please enter a valid email address' }),
  campusId: z.string().min(1, { message: 'Please select a campus' }),
  currency: z.string().min(1, { message: 'Please select a currency' }),
  amount: z.string().refine((v) => Number(v) > 0, { message: 'Please enter an amount' }),
  purpose: z.string().min(1, { message: 'Please select a purpose' }),
  note: z.string().optional(),
});

type Schema = z.infer<typeof schema>;

export function DonateForm() {
  const router = useRouter();
  const [config, setConfig] = useState<CheckoutConfig | null>(null);
  const [options, setOptions] = useState<RecurringGivingOptions | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<Schema>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      email: '',
      campusId: '',
      currency: '',
      amount: '',
      purpose: '',
      note: '',
    },
  });

  useEffect(() => {
    Promise.all([getCheckoutConfig(), getRecurringGivingOptions()])
      .then(([cfg, available]) => {
        setConfig(cfg);
        setOptions(available);
        if (!available.funds?.length || !available.campuses?.length || !available.currencies?.length) {
          setConfigError('Your church has not finished setting up online giving yet.');
          return;
        }
        form.setValue('currency', available.currencies[0].code);
        if (available.campuses.length === 1) form.setValue('campusId', available.campuses[0].id);
      })
      .catch((e) => {
        setConfigError(
          e instanceof ApiError && e.status < 500
            ? 'Online giving is not set up for your church yet. Contact your church to give.'
            : 'Online giving could not be loaded. Close this window and try again.'
        );
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit: SubmitHandler<Schema> = async (data) => {
    if (configError || !config) {
      toast.error(configError ?? 'Giving is not available right now.');
      return;
    }

    setSubmitting(true);

    try {
      const integrationType = chooseIntegration(config);
      const session = await createCustomerDonation({
        campusId: data.campusId,
        fundId: data.purpose,
        amount: parseFloat(data.amount),
        currency: data.currency,
        idempotencyKey: crypto.randomUUID(),
        integrationType,
        redirectPreference: 'PAYMENT_STATUS',
        donorName: data.fullName || undefined,
        donorEmail: data.email,
        note: data.note?.trim() || undefined,
      });

      if (integrationType === 'COLLECT_JS') {
        if (!session.paymentReference) throw new Error('Payment reference missing. Please try again.');
        if (!config.publicKey) throw new Error('Payment configuration missing. Please contact support.');
        const paymentToken = await startCollectJs(config.publicKey);
        const tokenSession = await exchangeCustomerCollectJsToken(session.paymentReference, paymentToken);
        if (!tokenSession.redirectUrl) throw new Error('Checkout session did not return a redirect URL. Please try again.');
        window.location.href = tokenSession.redirectUrl;
      } else {
        if (!session.redirectUrl) throw new Error('Checkout session did not return a redirect URL. Please try again.');
        window.location.href = session.redirectUrl;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink="/dashboard/givings"
      title="Give"
    >
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push('/dashboard/givings')}
          aria-label="Go back"
          className="text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <div className="flex flex-col items-center gap-3 text-center">
          <Image
            src="/auth/infinity-blue.svg"
            alt="Go Worship"
            width={64}
            height={22}
            className="h-[22px] w-[64px]"
          />
          <h1 className="text-[26px] leading-[110%] font-bold -tracking-[0.02em] lg:text-[32px]">
            {config?.tenantDisplayName ?? ''} Giving Platform
          </h1>
          <p className="max-w-[400px] font-poppins text-[15px] font-light">
            A generous person will prosper; whoever refreshes others will be
            refreshed.
          </p>
        </div>

        {configError && (
          <div className="rounded-[10px] bg-amber-50 border border-amber-200 px-4 py-3 text-[14px] text-amber-700">
            {configError}
          </div>
        )}

        <Form {...form}>
          <form
            className="flex w-full flex-col gap-5"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[15px] font-medium">
                    Full Name
                  </FormLabel>
                  <FormControl>
                    <Input className="h-[52px]" placeholder="Enter full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[15px] font-medium">
                    Email Address*
                  </FormLabel>
                  <FormControl>
                    <Input type="email" className="h-[52px]" placeholder="Enter email address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="campusId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[15px] font-medium">Campus*</FormLabel>
                  <FormControl>
                    <NativeSelect className="h-[52px]" {...field}>
                      <NativeSelectOption value="">Select a campus</NativeSelectOption>
                      {(options?.campuses ?? []).map((c) => (
                        <NativeSelectOption key={c.id} value={c.id}>{c.name}</NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[15px] font-medium">
                    Choose Currency
                  </FormLabel>
                  <FormControl>
                    <NativeSelect className="h-[52px]" {...field}>
                      {(options?.currencies ?? []).map((c) => (
                        <NativeSelectOption key={c.code} value={c.code}>{c.code}</NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[15px] font-medium">Amount*</FormLabel>
                  <FormControl>
                    <Input type="number" inputMode="decimal" className="h-[52px]" placeholder="Enter amount" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="purpose"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[15px] font-medium">
                    Purpose for giving*
                  </FormLabel>
                  <FormControl>
                    <NativeSelect className="h-[52px]" {...field}>
                      <NativeSelectOption value="">Select a purpose</NativeSelectOption>
                      {(options?.funds ?? []).map((f) => (
                        <NativeSelectOption key={f.id} value={f.id}>{f.name}</NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[15px] font-medium">Note (optional)</FormLabel>
                  <FormControl>
                    <Input className="h-[52px]" placeholder="Add a short note" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              size="lg"
              type="submit"
              disabled={submitting || !options || !!configError}
              className="mt-2 h-[56px] w-full"
            >
              {submitting ? 'Processing…' : 'Give Generously'}
            </Button>
          </form>
        </Form>
      </div>
    </SheetPage>
  );
}
