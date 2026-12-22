'use client';
import { FormAlert } from '@/components/ui/form-alert';
import { Button } from '@/components/ui/button';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import Image from 'next/image';
import { FormEvent, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

type OtpFormProps = {
  onVerify(otp: string): void | Promise<void>;
  onResend?(): void | Promise<void>;
  verifyLabel?: string;
  /** Number of OTP slots. */
  digits?: number;
  /** Description shown above the OTP slots. */
  label?: ReactNode;
  /** Heading rendered as h1 after the logo, shown instead of `label`. */
  title?: string;
  /** Optional node rendered between the heading and the code boxes. */
  header?: ReactNode | null;
  /** Footer row under the resend/timer line. */
  footer?: ReactNode | null;
};

const SLOT_CLASS =
  'size-[52px] rounded-[6px] border-[0.5px] border-[#3E3E3E] text-[22px] font-bold lg:size-[64px] lg:text-[32px]';

export function OtpForm({
  onVerify,
  onResend,
  verifyLabel = 'Verify Code',
  digits = 6,
  label,
  title,
  header,
  footer,
}: OtpFormProps) {
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [timeLeft, setTimeLeft] = useState(onResend ? 60 : 0);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [timeLeft]);

  const handleResend = onResend
    ? async () => {
        setResending(true);
        try {
          await onResend();
          setTimeLeft(60);
        } finally {
          setResending(false);
        }
      }
    : undefined;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (otp.length < digits) {
      toast.error(`Please enter the ${digits}-digit code`, {
        position: 'bottom-right',
        duration: 3000,
      });
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onVerify(otp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col gap-8">
      <Image
        src="/auth/infinity-blue.svg"
        alt="Go Worship"
        width={64}
        height={22}
        className="h-[22px] w-[64px]"
      />

      {title ? (
        <h1 className="text-page-title">{title}</h1>
      ) : (
        <p className="text-[16px] font-medium">{label}</p>
      )}
      {header}

      <form className="flex w-full flex-col gap-8" onSubmit={handleSubmit}>
        <InputOTP
          maxLength={digits}
          value={otp}
          onChange={setOtp}
          pattern={REGEXP_ONLY_DIGITS}
          className="w-full"
        >
          <InputOTPGroup className="w-full justify-between gap-3">
            {Array.from({ length: digits }).map((_, i) => (
              <InputOTPSlot key={i} index={i} className={SLOT_CLASS} />
            ))}
          </InputOTPGroup>
        </InputOTP>

        {error && <FormAlert variant="error">{error}</FormAlert>}

        <Button
          size="lg"
          className="h-[52px] w-full"
          type="submit"
          disabled={submitting}
        >
          {submitting ? 'Verifying…' : verifyLabel}
        </Button>

        {handleResend && (
          <div className="flex w-full items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => void handleResend()}
              disabled={resending || timeLeft > 0}
              className={`text-[15px] font-medium text-brand-blue ${resending || timeLeft > 0 ? 'cursor-default opacity-50' : 'hover:underline'}`}
            >
              {resending ? 'Sending…' : 'Resend code'}
            </button>
            {timeLeft > 0 && (
              <span className="text-[15px] text-brand-gray-500">
                {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
              </span>
            )}
          </div>
        )}

        {footer}
      </form>
    </div>
  );
}
