'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import { useForm, type SubmitHandler } from 'react-hook-form';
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
import { codeLabel } from '@/lib/utils';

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

const FIELDS = [
  { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'New password', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password' },
] as const;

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

  return (
    <div className="rounded-[14px] border border-[#eee] bg-white p-6">
      <div className="flex items-center gap-2">
        <KeyRound className="size-5 text-[#555]" />
        <h2 className="text-[16px] font-bold">Password</h2>
      </div>
      <p className="mt-1 text-[13px] text-brand-gray-500">Use a strong password you don&apos;t reuse anywhere else.</p>
      {changedAt && (
        <p className="mt-1 text-[13px] text-brand-gray-500">
          Last changed {longDate(changedAt)}.
        </p>
      )}
      {passwordExpiresAt && (
        <p className="mt-1 text-[13px] text-brand-gray-500">
          {new Date(passwordExpiresAt) > new Date() ? 'Expires' : 'Expired'} on {longDate(passwordExpiresAt)}.
        </p>
      )}
      {riskLevel && (
        <p className="mt-1 text-[13px] text-brand-gray-500">Account risk level: {codeLabel(riskLevel)}.</p>
      )}
      {security.failed && (
        <LoadError message="Your security notices could not be loaded." onRetry={security.reload} className="mt-3" />
      )}
      {notices.length > 0 && (
        <ul aria-label="Security notices" className="mt-3 flex flex-col gap-2">
          {notices.map((notice) => (
            <li key={notice.id} className="rounded-[8px] bg-[#fff4e5] px-3 py-2 text-[13px] text-[#8a4b00]">
              {notice.title && <p className="font-semibold">{notice.title}</p>}
              {notice.message && <p>{notice.message}</p>}
            </li>
          ))}
        </ul>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="mt-5 flex flex-col items-start gap-5">
          <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
            {FIELDS.map(({ name, label, autoComplete }) => (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{label}</FormLabel>
                    <FormControl>
                      <PasswordInput containerProps={{ className: 'h-[48px]' }} autoComplete={autoComplete} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
          </div>
          <Button type="submit" className="h-[44px] px-6" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Updating…' : 'Update password'}
          </Button>
        </form>
      </Form>
      {stepUpDialog}
    </div>
  );
}
