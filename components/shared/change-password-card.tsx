'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Check, KeyRound, ShieldCheck } from 'lucide-react';
import { useForm, useWatch, type SubmitHandler } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useStepUp } from '@/components/ministry/use-step-up';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { PasswordInput } from '@/components/ui/password-input';
import { LoadError } from '@/components/shared/load-error';
import { changePassword, getSelfPasswordStatus, getSelfSecuritySummary } from '@/lib/api/auth';
import { useLoad } from '@/lib/api/use-load';
import { securitySummary } from '@/lib/security-summary';
import { passwordStrength, type PasswordStrength } from '@/lib/password-strength';
import { cn, codeLabel } from '@/lib/utils';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(8, 'Use at least 8 characters').max(128, 'Use at most 128 characters'),
    confirmPassword: z.string().min(1, 'Enter the new password again'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type PasswordForm = z.infer<typeof schema>;

const loadSecuritySummary = () => getSelfSecuritySummary().then(securitySummary);

const longDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'long' });

/** Lets the signed-in person change their own password. */
export function ChangePasswordCard() {
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const status = useLoad(getSelfPasswordStatus);
  const changedAt = status.data?.passwordChangedAt;
  const security = useLoad(loadSecuritySummary);
  const { riskLevel, passwordExpiresAt, notices = [] } = security.data ?? {};
  const form = useForm<PasswordForm>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const submit: SubmitHandler<PasswordForm> = async ({ currentPassword, newPassword }) => {
    try {
      await runWithStepUp(
        () => changePassword(currentPassword, newPassword),
        () => {
          toast.success('Password changed');
          form.reset();
          status.reload();
          security.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Your password could not be changed.');
    }
  };

  const [newPassword, confirmPassword] = useWatch({ control: form.control, name: ['newPassword', 'confirmPassword'] });
  const strength = passwordStrength(newPassword);
  const matches = confirmPassword.length > 0 && confirmPassword === newPassword;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="rounded-[16px] border border-[#eee] bg-white p-5 sm:p-8">
        <div className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-blue/10">
            <KeyRound className="size-5 text-brand-blue" />
          </span>
          <div>
            <h2 className="text-section-title">Change password</h2>
            <p className="mt-0.5 text-[13px] text-brand-gray-500">
              Use a strong password you don&apos;t reuse anywhere else.
            </p>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="mt-7 flex max-w-[520px] flex-col gap-5">
            <FormField
              control={form.control}
              name="currentPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current password</FormLabel>
                  <FormControl>
                    <PasswordInput containerProps={{ className: 'h-11' }} autoComplete="current-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="h-px bg-[#eee]" />

            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <FormControl>
                    <PasswordInput containerProps={{ className: 'h-11' }} autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                  {strength.score > 0 && <StrengthMeter strength={strength} />}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm new password</FormLabel>
                  <FormControl>
                    <PasswordInput containerProps={{ className: 'h-11' }} autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                  {matches && (
                    <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#34a853]">
                      <Check className="size-3.5" /> Passwords match
                    </p>
                  )}
                </FormItem>
              )}
            />

            <Button type="submit" className="mt-1 h-11 w-full sm:w-fit sm:px-8" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Updating…' : 'Update password'}
            </Button>
          </form>
        </Form>
      </section>

      <aside className="flex flex-col gap-4 self-start rounded-[16px] border border-[#eee] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e7f7ee]">
            <ShieldCheck className="size-5 text-[#34a853]" />
          </span>
          <h3 className="text-[15px] font-semibold">Password status</h3>
        </div>
        <dl className="flex flex-col gap-3 text-[13px]">
          <StatusRow label="Last changed" value={changedAt ? longDate(changedAt) : 'Not recorded'} />
          {passwordExpiresAt && (
            <StatusRow
              label={new Date(passwordExpiresAt) > new Date() ? 'Expires' : 'Expired'}
              value={longDate(passwordExpiresAt)}
            />
          )}
          {riskLevel && <StatusRow label="Account risk level" value={codeLabel(riskLevel)} />}
        </dl>
        {security.failed && (
          <LoadError message="Your security notices could not be loaded." onRetry={security.reload} />
        )}
        {notices.length > 0 && (
          <ul aria-label="Security notices" className="flex flex-col gap-2">
            {notices.map((notice) => (
              <li key={notice.id} className="rounded-[8px] bg-[#fff4e5] px-3 py-2 text-[13px] text-[#8a4b00]">
                {notice.title && <p className="font-semibold">{notice.title}</p>}
                {notice.message && <p>{notice.message}</p>}
              </li>
            ))}
          </ul>
        )}
        <div className="rounded-[10px] bg-[#f4f7ff] p-3.5 text-[12.5px] leading-relaxed text-brand-gray-500">
          Pick something long that only you would remember. A few unrelated words with a number and a symbol
          is stronger than a short, complicated one.
        </div>
      </aside>
      {stepUpDialog}
    </div>
  );
}

const STRENGTH_COLOURS = ['', 'bg-brand-red', 'bg-[#f5a623]', 'bg-brand-blue', 'bg-[#34a853]'] as const;

function StrengthMeter({ strength }: { strength: PasswordStrength }) {
  return (
    <div className="flex flex-col gap-1.5" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={cn('h-1.5 flex-1 rounded-full', level <= strength.score ? STRENGTH_COLOURS[strength.score] : 'bg-[#e8e8e8]')}
          />
        ))}
      </div>
      <p className="text-[12px] text-brand-gray-500">
        Strength: <span className="font-semibold text-[#333]">{strength.label}</span>
        {strength.tips.length > 0 && ` · ${strength.tips[0]}`}
      </p>
    </div>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#f0f0f0] pb-3 last:border-0 last:pb-0">
      <dt className="text-brand-gray-500">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
