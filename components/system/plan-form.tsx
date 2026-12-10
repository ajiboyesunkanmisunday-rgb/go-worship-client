'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SheetPage } from '@/components/ui/sheet-page';
import { ResultModal } from '@/components/system/result-modal';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { StepUpMfaDialog, isStepUpChallenge } from '@/components/shared/step-up-mfa-dialog';
import type { StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useState, useEffect } from 'react';
import { getSystemBillingPlan, createSystemBillingPlan, updateSystemBillingPlan, deleteSystemBillingPlan } from '@/lib/api/system';
import { toast } from 'sonner';

function Field({
  label,
  children,
  error,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[13px] font-medium text-[#333]">{label}</label>
      {children}
      {error && <p className="text-[12px] text-destructive">{error}</p>}
    </div>
  );
}

/** Create / Edit subscription plan slide-over (System → Plans & Billing). */
export function PlanForm({ mode, id }: { mode: 'create' | 'edit'; id?: string }) {
  const router = useRouter();
  const isEdit = mode === 'edit';
  const back = '/system/plans';
  const [result, setResult] = useState<'saved' | 'deleted' | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [plan, setPlan] = useState({ name: '', price: '', users: '', campuses: '', code: '', currency: 'USD', billingCycle: 'MONTHLY', description: '', trialPeriodDays: '0', active: true, publicPlan: false });
  const [formKey, setFormKey] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [challenge, setChallenge] =
    useState<{ response: StepUpMfaChallengeResponse; action: 'saved' | 'deleted' } | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>(isEdit ? 'loading' : 'ready');

  useEffect(() => {
    if (!isEdit || !id) return;
    getSystemBillingPlan(id)
      .then((d) => {
        setPlan({
          name: String(d.name ?? ''),
          price: String(d.price ?? ''),
          users: String(d.maxUsers ?? ''),
          campuses: String(d.maxCampuses ?? ''),
          code: String(d.code ?? ''),
          currency: String(d.currency ?? 'USD'),
          billingCycle: String(d.billingCycle ?? 'MONTHLY'),
          description: String(d.description ?? ''),
          trialPeriodDays: String(d.trialPeriodDays ?? 0),
          active: d.active !== false,
          publicPlan: d.publicPlan === true,
        });
        setFormKey((k) => k + 1);
        setLoadState('ready');
      })
      .catch(() => setLoadState('failed'));
  }, [isEdit, id]);

  const toPlanCode = (name: string) =>
    name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errors: Record<string, string> = {};
    if (!fd.get('name')) errors.name = 'Plan name is required';
    if (!fd.get('price')) errors.price = 'Price is required';
    if (!fd.get('currency')) errors.currency = 'Currency is required';
    if (!fd.get('billingCycle')) errors.billingCycle = 'Billing cycle is required';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    const name = String(fd.get('name') ?? '');
    const maxUsersRaw = fd.get('users');
    const maxCampusesRaw = fd.get('campuses');
    const payload = {
      name,
      code: isEdit ? String(fd.get('code') ?? '') : toPlanCode(name),
      description: String(fd.get('description') ?? '').trim(),
      price: String(fd.get('price') ?? '0'),
      currency: String(fd.get('currency') ?? 'USD'),
      billingCycle: String(fd.get('billingCycle') ?? 'MONTHLY'),
      trialPeriodDays: Number(fd.get('trialPeriodDays') ?? 0),
      maxUsers: maxUsersRaw !== '' && maxUsersRaw !== null ? Number(maxUsersRaw) : null,
      maxCampuses: maxCampusesRaw !== '' && maxCampusesRaw !== null ? Number(maxCampusesRaw) : null,
      active: fd.has('active'),
      publicPlan: fd.has('publicPlan'),
    };
    setBusy(true);
    try {
      const data = isEdit && id
        ? await updateSystemBillingPlan(id, payload)
        : await createSystemBillingPlan(payload);
      if (isStepUpChallenge(data)) {
        setChallenge({ response: data, action: 'saved' });
        return;
      }
      setResult('saved');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save plan. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const deletePlan = async () => {
    if (!id) return;
    setBusy(true);
    try {
      const outcome = await deleteSystemBillingPlan(id);
      if (isStepUpChallenge(outcome)) {
        setChallenge({ response: outcome, action: 'deleted' });
        return;
      }
      setResult('deleted');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not delete plan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink={back}
      title={isEdit ? 'Edit plan' : 'Create New Plan'}
    >
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <div>
          <h1 className="text-[22px] font-bold text-brand-blue">
            {isEdit ? 'Edit plan' : 'Create New Plan'}
          </h1>
          <p className="mt-1 text-[13px] text-brand-gray-500">
            {isEdit
              ? "Edit a plan's details for tenants"
              : 'Add a new subscription plan for tenants'}
          </p>
        </div>

        <form key={formKey} className="flex flex-col gap-5" onSubmit={onSubmit}>
          <Field label={<>Plan Name&#42;</>} error={fieldErrors.name}>
            <Input
              name="name"
              className="h-[48px]"
              placeholder="e.g Professional"
              defaultValue={isEdit ? plan.name : undefined}
            />
          </Field>

          {isEdit && (
            <Field label="Plan Code" error={fieldErrors.code}>
              <Input
                name="code"
                className="h-[48px]"
                placeholder="e.g PROFESSIONAL"
                defaultValue={plan.code}
                readOnly
              />
            </Field>
          )}

          <Field label="Description" error={fieldErrors.description}>
            <Input
              name="description"
              className="h-[48px]"
              placeholder="Short description of this plan"
              defaultValue={isEdit ? plan.description : undefined}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={<>Currency&#42;</>} error={fieldErrors.currency}>
              <select
                name="currency"
                className="h-[48px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                defaultValue={isEdit ? plan.currency : 'USD'}
              >
                <option value="USD">USD — US Dollar</option>
                <option value="GBP">GBP — British Pound</option>
                <option value="EUR">EUR — Euro</option>
                <option value="NGN">NGN — Nigerian Naira</option>
              </select>
            </Field>
            <Field label={<>Billing Cycle&#42;</>} error={fieldErrors.billingCycle}>
              <select
                name="billingCycle"
                className="h-[48px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                defaultValue={isEdit ? plan.billingCycle : 'MONTHLY'}
              >
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="YEARLY">Yearly</option>
                <option value="ONE_TIME">One-time</option>
                <option value="CUSTOM">Custom</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={<>Price&#42;</>} error={fieldErrors.price}>
              <Input
                name="price"
                type="number"
                min="0"
                step="0.0001"
                className="h-[48px]"
                placeholder="Enter Price"
                defaultValue={isEdit ? plan.price : undefined}
              />
            </Field>
            <Field label="Trial Days">
              <Input
                name="trialPeriodDays"
                type="number"
                min="0"
                step="1"
                className="h-[48px]"
                placeholder="0"
                defaultValue={isEdit ? plan.trialPeriodDays : '0'}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Max Users (blank = unlimited)" error={fieldErrors.users}>
              <Input
                name="users"
                type="number"
                min="0"
                step="1"
                className="h-[48px]"
                placeholder="Unlimited"
                defaultValue={isEdit ? plan.users : undefined}
              />
            </Field>
            <Field label="Max Campuses (blank = unlimited)">
              <Input
                name="campuses"
                type="number"
                min="0"
                step="1"
                className="h-[48px]"
                placeholder="Unlimited"
                defaultValue={isEdit ? plan.campuses : undefined}
              />
            </Field>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex cursor-pointer items-center gap-2 text-[13px]">
              <input
                name="active"
                type="checkbox"
                className="size-4 rounded"
                defaultChecked={isEdit ? plan.active : true}
              />
              Active
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-[13px]">
              <input
                name="publicPlan"
                type="checkbox"
                className="size-4 rounded"
                defaultChecked={isEdit ? plan.publicPlan : false}
              />
              Public catalog
            </label>
          </div>

          {loadState === 'failed' && (
            <p role="alert" className="text-[13px] text-[#eb0000]">
              This plan could not be loaded, so it cannot be saved or deleted. Reload the page to try again.
            </p>
          )}

          <Button size="lg" type="submit" className="mt-1 h-[52px] w-full" disabled={loadState !== 'ready' || busy}>
            {busy ? 'Saving…' : isEdit ? 'Update plan' : 'Create plan'}
          </Button>

          {isEdit && (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              disabled={loadState !== 'ready' || busy}
              className="text-[14px] font-semibold text-[#eb0000] disabled:opacity-50"
            >
              Delete plan
            </button>
          )}
        </form>

        <ResultModal
          variant="success"
          open={result !== null}
          onOpenChange={(v) => {
            if (!v) {
              setResult(null);
              router.push(back);
            }
          }}
          message={
            result === 'deleted'
              ? 'The subscription plan was removed from the catalog'
              : isEdit
                ? 'You have successfully updated the subscription plan'
                : 'You have successfully created a new subscription plan'
          }
        />

        <ConfirmModal
          open={confirmingDelete}
          onOpenChange={setConfirmingDelete}
          onConfirm={() => {
            setConfirmingDelete(false);
            void deletePlan();
          }}
        />

        {challenge && (
          <StepUpMfaDialog
            challenge={challenge.response}
            onSuccess={() => {
              setResult(challenge.action);
              setChallenge(null);
            }}
            onClose={() => setChallenge(null)}
          />
        )}
      </div>
    </SheetPage>
  );
}
