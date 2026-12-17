'use client';

/**
 * Recurring giving + saved payment methods.
 *
 * Uses authenticated customer endpoints (verified in 177-path live spec):
 *   GET /customer/payment-methods
 *   GET /customer/recurring-giving
 *   POST /customer/recurring-giving
 *   POST /customer/recurring-giving/{id}/pause|resume|cancel
 *   PUT /customer/payment-methods/{id}/default
 *   DELETE /customer/payment-methods/{id}
 *
 * Blocked on a giving-enabled tenant for live-testing (same as all giving).
 */

import { useEffect, useState } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { LoadError } from '@/components/shared/load-error';
import { CollectJsForm } from '@/components/givings/collect-js-form';
import * as Dialog from '@radix-ui/react-dialog';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import {
  getCustomerPaymentMethods,
  setDefaultCustomerPaymentMethod,
  revokeCustomerPaymentMethod,
  getCustomerRecurringGiving,
  getRecurringGivingOptions,
  saveMemberPaymentMethod,
  COLLECT_JS_CONFIGURATION_PATH,
  type RecurringGivingOptions,
  createCustomerRecurringGiving,
  pauseCustomerRecurringGiving,
  resumeCustomerRecurringGiving,
  cancelCustomerRecurringGiving,
} from '@/lib/api/customer';
import {
  frequencyLabel,
  cardLabel,
  type PaymentMethod,
  type RecurringGiving,
  type RecurringGivingFrequency,
} from '@/lib/api/giving';
import { ListSkeleton } from '@/components/shared/list-skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import { ConfirmModal } from '@/components/shared/confirm-modal';

const FREQUENCIES: RecurringGivingFrequency[] = [
  'WEEKLY',
  'BIWEEKLY',
  'MONTHLY',
  'QUARTERLY',
  'SEMIANNUALLY',
  'ANNUALLY',
];

const schema = z.object({
  amount: z.string().min(1, 'Enter an amount'),
  currency: z.string().min(1),
  frequency: z.string().min(1, 'Choose a frequency'),
  fundId: z.string().min(1, 'Select a fund'),
  paymentMethodId: z.string().min(1, 'Select a payment method'),
});

type Schema = z.infer<typeof schema>;

export function RecurringContent() {
  const [confirming, setConfirming] = useState<{ kind: 'gift' | 'card'; id: string } | null>(null);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [schedules, setSchedules] = useState<RecurringGiving[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [options, setOptions] = useState<RecurringGivingOptions | null>(null);
  const [optionsFailed, setOptionsFailed] = useState(false);
  const [addingCard, setAddingCard] = useState(false);

  const form = useForm<Schema>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: '',
      currency: 'USD',
      frequency: 'MONTHLY',
      fundId: '',
      paymentMethodId: '',
    },
  });

  const fetchGiving = () =>
    Promise.all([getCustomerPaymentMethods(), getCustomerRecurringGiving()])
      .then(([pm, rg]) => {
        setMethods(pm as unknown as PaymentMethod[]);
        setSchedules(rg as unknown as RecurringGiving[]);
      })
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false));

  const fetchOptions = () =>
    getRecurringGivingOptions().then(setOptions).catch(() => setOptionsFailed(true));

  const load = () => {
    setLoading(true);
    setLoadFailed(false);
    return fetchGiving();
  };

  useEffect(() => {
    void fetchGiving();
    void fetchOptions();
  }, []);

  const onSubmit: SubmitHandler<Schema> = async (data) => {
    setBusy(true);
    try {
      await createCustomerRecurringGiving({
        amount: parseFloat(data.amount),
        currency: data.currency,
        frequency: data.frequency as RecurringGivingFrequency,
        fundId: data.fundId,
        paymentMethodId: data.paymentMethodId,
      });
      toast.success('Recurring gift set up');
      setShowForm(false);
      form.reset();
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to create recurring gift');
    } finally {
      setBusy(false);
    }
  };

  const handlePause = async (id: string) => {
    setBusy(true);
    try {
      await pauseCustomerRecurringGiving(id);
      toast.success('Paused');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const handleResume = async (id: string) => {
    setBusy(true);
    try {
      await resumeCustomerRecurringGiving(id);
      toast.success('Resumed');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (id: string) => {
    setBusy(true);
    try {
      await cancelCustomerRecurringGiving(id);
      toast.success('Cancelled');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    setBusy(true);
    try {
      await setDefaultCustomerPaymentMethod(id);
      toast.success('Default card updated');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCard = async (id: string) => {
    setBusy(true);
    try {
      await revokeCustomerPaymentMethod(id);
      toast.success('Card removed');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <ListSkeleton />;
  }

  if (loadFailed) {
    return (
      <div className="px-6 py-8 md:px-[60px]">
        <LoadError message="Your saved cards and recurring gifts could not be loaded." onRetry={() => void load()} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 px-6 py-8 md:px-[60px]">
      {/* Saved payment methods */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-section-title">Payment methods</h2>
          <Button size="sm" variant="outline" onClick={() => setAddingCard(true)}>
            Add payment method
          </Button>
        </div>
        {methods.length === 0 ? (
          <p className="text-[14px] text-[#888]">
            No saved cards yet. Add a card here or complete a one-time gift to save one.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {methods.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between rounded-[12px] border border-[#e5e7eb] px-4 py-3"
              >
                <div className="flex flex-col">
                  <span className="text-[14px] font-medium">{cardLabel(m)}</span>
                  {m.isDefault && (
                    <span className="text-[12px] text-brand-blue">Default</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {!m.isDefault && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSetDefault(m.id)}
                      className="text-[13px] text-brand-blue hover:underline disabled:opacity-50"
                    >
                      Set default
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirming({ kind: 'card', id: m.id })}
                    className="text-[13px] text-destructive hover:underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog.Root open={addingCard} onOpenChange={setAddingCard}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-6">
            <Dialog.Title className="text-[18px] font-bold">Save a payment method</Dialog.Title>
            <Dialog.Description className="mt-1 mb-4 text-[12px] text-brand-gray-500">
              Save a card for your recurring gifts.
            </Dialog.Description>
            {addingCard && (
              <CollectJsForm
                configurationUrl={COLLECT_JS_CONFIGURATION_PATH}
                label="Save payment method"
                consentLabel="I authorize this church to save my card for the recurring gifts I set up. I can pause or cancel those gifts."
                submitToken={async (token) => { await saveMemberPaymentMethod(token); }}
                onComplete={() => void load()}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Recurring schedules */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-section-title">Recurring gifts</h2>
          {methods.length > 0 && (
            <Button size="sm" onClick={() => setShowForm((v) => !v)}>
              {showForm ? 'Cancel' : '+ Set up recurring gift'}
            </Button>
          )}
        </div>

        {showForm && optionsFailed && (
          <LoadError
            message="The list of funds could not be loaded."
            onRetry={() => { setOptionsFailed(false); void fetchOptions(); }}
          />
        )}
        {showForm && !optionsFailed && !options && (
          <p role="status" className="text-[14px] text-[#888]">Loading funds…</p>
        )}
        {showForm && !optionsFailed && options && !options.funds?.length && (
          <p className="text-[14px] text-[#888]">
            Your church has not set up any funds for recurring gifts yet.
          </p>
        )}

        {showForm && !optionsFailed && !!options?.funds?.length && (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex max-w-[480px] flex-col gap-4 rounded-[12px] border border-[#e5e7eb] p-5"
            >
              <h3 className="text-card-title">New recurring gift</h3>

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          placeholder="0"
                          className="h-10"
                          {...field}
                        />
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
                      <FormLabel>Currency</FormLabel>
                      <FormControl>
                        <NativeSelect className="h-10" {...field}>
                          {options.currencies?.length
                            ? options.currencies.map((c) => (
                                <NativeSelectOption key={c.code} value={c.code}>{c.code}</NativeSelectOption>
                              ))
                            : ['USD', 'NGN', 'GBP', 'CAD'].map((code) => (
                                <NativeSelectOption key={code} value={code}>{code}</NativeSelectOption>
                              ))}
                        </NativeSelect>
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="frequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Frequency</FormLabel>
                    <FormControl>
                      <NativeSelect className="h-10" {...field}>
                        {FREQUENCIES.map((f) => (
                          <NativeSelectOption key={f} value={f}>
                            {frequencyLabel(f)}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="fundId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fund / Purpose</FormLabel>
                    <FormControl>
                      <NativeSelect className="h-10" {...field}>
                        <NativeSelectOption value="">Select a fund</NativeSelectOption>
                        {options.funds!.map((fund) => (
                          <NativeSelectOption key={fund.id} value={fund.id}>{fund.name}</NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="paymentMethodId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment method</FormLabel>
                    <FormControl>
                      <NativeSelect className="h-10" {...field}>
                        <NativeSelectOption value="">
                          Select a card
                        </NativeSelectOption>
                        {methods.map((m) => (
                          <NativeSelectOption key={m.id} value={m.id}>
                            {cardLabel(m)}
                            {m.isDefault ? ' (default)' : ''}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={busy} className="mt-2">
                {busy ? 'Setting up…' : 'Start recurring gift'}
              </Button>
            </form>
          </Form>
        )}

        {schedules.length === 0 ? (
          <EmptyState title="No recurring gifts set up yet" compact />
        ) : (
          <ul className="flex flex-col gap-3">
            {schedules.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between rounded-[12px] border border-[#e5e7eb] px-4 py-4"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-bold">
                    {s.currency} {s.amount.toLocaleString()} / {frequencyLabel(s.frequency)}
                  </span>
                  <span
                    className={`text-[12px] font-medium ${
                      s.status === 'ACTIVE'
                        ? 'text-green-600'
                        : s.status === 'PAUSED'
                        ? 'text-amber-600'
                        : 'text-[#888]'
                    }`}
                  >
                    {s.status}
                  </span>
                  {s.nextPaymentDate && (
                    <span className="text-[12px] text-[#888]">
                      Next: {new Date(s.nextPaymentDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {s.status === 'ACTIVE' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handlePause(s.id)}
                      className="text-[13px] text-amber-600 hover:underline disabled:opacity-50"
                    >
                      Pause
                    </button>
                  )}
                  {s.status === 'PAUSED' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleResume(s.id)}
                      className="text-[13px] text-green-600 hover:underline disabled:opacity-50"
                    >
                      Resume
                    </button>
                  )}
                  {(s.status === 'ACTIVE' || s.status === 'PAUSED') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirming({ kind: 'gift', id: s.id })}
                      className="text-[13px] text-destructive hover:underline disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <ConfirmModal
        open={confirming !== null}
        onOpenChange={(open) => { if (!open) setConfirming(null); }}
        title={confirming?.kind === 'gift' ? 'Cancel this recurring gift?' : 'Remove this payment method?'}
        description={confirming?.kind === 'gift' ? 'No further gifts will be taken.' : 'The card is removed from your account.'}
        confirmLabel={confirming?.kind === 'gift' ? 'Cancel gift' : 'Remove'}
        cancelLabel="Keep it"
        destructive
        busy={busy}
        onConfirm={() => {
          const target = confirming;
          setConfirming(null);
          if (!target) return;
          if (target.kind === 'gift') void handleCancel(target.id);
          else void handleDeleteCard(target.id);
        }}
      />
    </div>
  );
}
