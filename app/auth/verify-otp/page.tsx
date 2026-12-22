'use client';

import { safeNextPath } from '@/lib/utils';
import { AuthLayout } from '@/components/auth/layout';
import { OtpForm } from '@/components/auth/otp-form';
import { beginLoginMfa, getMfaPushStatus, getMfaSettings, verifyLoginMfa } from '@/lib/api/auth';
import { CODE_METHODS, openingMethod, rememberDefaultMethod, sentCodeId } from '@/lib/sign-in-method';
import { toast } from 'sonner';
import { portalForRoles } from '@/lib/portal';
import { FormAlert } from '@/components/ui/form-alert';
import { Button } from '@/components/ui/button';
import { getPasskey, passkeyError, passkeyOptions } from '@/lib/passkey';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

function methodLabel(m: string) {
  switch (m) {
    case 'TOTP':      return 'Authenticator app';
    case 'OTP_EMAIL': return 'Email code';
    case 'OTP_SMS':   return 'SMS code';
    case 'PASSKEY':   return 'Passkey';
    case 'PUSH_FCM':  return 'Push notification';
    default:          return m;
  }
}

const CODE_SENT_MESSAGE: Record<string, string> = {
  OTP_EMAIL: 'We sent a code to your email.',
  OTP_SMS: 'We sent a code to your phone by text message.',
};

function methodDescription(m: string) {
  switch (m) {
    case 'TOTP':
      return 'Enter the 6-digit code from your authenticator app (Google Authenticator, Authy, 1Password).';
    case 'OTP_EMAIL':
      return 'Enter the verification code sent to your email address.';
    case 'OTP_SMS':
      return 'Enter the verification code sent to your phone number.';
    case 'PASSKEY':
      return 'Use the passkey saved on this device, on your phone or on a security key.';
    case 'PUSH_FCM':
      return 'Approve the request on your registered device.';
    default:
      return `Enter the code for ${methodLabel(m)}.`;
  }
}

type ShellProps = {
  imgSrc?: string;
  imgAlt?: string;
  imgClassName?: string;
  logoSrc?: string;
  flat?: boolean;
};

function LoginMfaPage({
  mfaSessionId,
  allowedMethods,
  primaryFactor,
  nextPath,
  rememberMe,
  shellProps,
}: {
  mfaSessionId: string;
  allowedMethods: string[];
  primaryFactor: string | null;
  nextPath?: string | null;
  rememberMe?: boolean;
  shellProps?: ShellProps;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const methods = [...CODE_METHODS, ...allowedMethods.filter((m) => !CODE_METHODS.includes(m))];
  const someNotSetUp = methods.some((m) => !allowedMethods.includes(m));

  const [selectedMethod, setSelectedMethod] = useState(() => openingMethod(allowedMethods, primaryFactor));
  const [tokenId, setTokenId] = useState<string | null>(null);
  const [phase, setPhase] = useState<'waiting' | 'enter_code' | 'push_polling' | 'passkey'>('waiting');
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [pushChallengeId, setPushChallengeId] = useState<string | null>(null);
  const [beginError, setBeginError] = useState<string | null>(null);

  const loginHref =
    pathname.startsWith('/system')         ? '/system/login'
    : pathname.startsWith('/ministry-admin') ? '/ministry-admin/login'
    : pathname.startsWith('/ministry')       ? '/ministry/login'
    : pathname.startsWith('/sermon-admin')   ? '/sermon-admin/login'
    : pathname.startsWith('/group-leader')   ? '/group-leader/login'
    : '/auth/login';

  const finishSignIn = useCallback(
    (roles?: string[]) => {
      // Not awaited: signing in does not depend on it.
      getMfaSettings()
        .then(({ data }) => rememberDefaultMethod(data?.preferredMethod))
        .catch(() => {});
      router.replace(nextPath ?? (roles?.length ? portalForRoles(roles) : '/dashboard'));
    },
    [nextPath, router]
  );

  const begin = useCallback(
    async (method: string) => {
      setBeginError(null);
      if (method === 'PASSKEY') {
        setPhase('passkey');
        return;
      }
      setPhase('waiting');
      try {
        const res = await beginLoginMfa({ mfaSessionId, method });
        const tid = sentCodeId(res) || null;
        setTokenId(tid);
        if (method === 'PUSH_FCM') {
          const challengeId = tid;
          setPushChallengeId(challengeId);
          setPhase('push_polling');
          if (challengeId) {
            const poll = async () => {
              try {
                const status = await getMfaPushStatus(challengeId);
                if (status.status === 'APPROVED') {
                  const verifyRes = await verifyLoginMfa({ mfaSessionId, method, code: '', challengeId, rememberMe });
                  finishSignIn(verifyRes.roles);
                } else if (status.status === 'DENIED' || status.status === 'EXPIRED') {
                  setBeginError('Push notification was denied. Try another method.');
                  setPhase('waiting');
                } else {
                  setTimeout(poll, 3000);
                }
              } catch {
                setBeginError('Push verification failed. Try another method.');
                setPhase('waiting');
              }
            };
            setTimeout(poll, 3000);
          }
        } else {
          setPhase('enter_code');
        }
        if (method === 'PUSH_FCM') {
          toast.success('Push notification sent. Approve on your device.', { position: 'bottom-right', duration: 6000 });
        } else if (CODE_SENT_MESSAGE[method]) {
          toast.success(CODE_SENT_MESSAGE[method], { position: 'bottom-right', duration: 4000 });
        }
      } catch (e) {
        setBeginError(e instanceof Error ? e.message : 'Failed to start verification');
        setPhase('enter_code');
      }
    },
    [mfaSessionId]
  );

  // Sends a new code without leaving the code screen, so typed digits stay.
  const resend = useCallback(
    async (method: string) => {
      try {
        const res = await beginLoginMfa({ mfaSessionId, method });
        setTokenId(sentCodeId(res) || null);
        toast.success(CODE_SENT_MESSAGE[method] ?? 'We sent a new code.', { position: 'bottom-right', duration: 4000 });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Could not send a new code. Try again in a moment.', {
          position: 'bottom-right',
          duration: 5000,
        });
      }
    },
    [mfaSessionId]
  );

  // Only the selected method is started, so no other code is sent.
  useEffect(() => {
    begin(selectedMethod);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTabChange = (method: string) => {
    // Choosing the current method again would send a second code.
    if (method === selectedMethod && !beginError) return;
    setSelectedMethod(method);
    setTokenId(null);
    begin(method);
  };

  const handleVerify = async (code: string) => {
    const res = await verifyLoginMfa({ mfaSessionId, method: selectedMethod, code, tokenId, rememberMe });
    finishSignIn(res.roles);
  };

  const handlePasskey = async () => {
    setBeginError(null);
    setPasskeyBusy(true);
    try {
      const started = await beginLoginMfa({ mfaSessionId, method: 'PASSKEY' });
      const passkeyJson = await getPasskey(passkeyOptions(started));
      const res = await verifyLoginMfa({ mfaSessionId, method: 'PASSKEY', code: '', passkeyJson, rememberMe });
      finishSignIn(res.roles);
    } catch (e) {
      setBeginError(passkeyError(e));
      setPasskeyBusy(false);
    }
  };

  const methodTabsHeader = (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] font-medium text-brand-gray-500">Verify with</p>
      <div className="flex flex-wrap gap-2">
        {methods.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={selectedMethod === m}
            disabled={phase === 'waiting' || !allowedMethods.includes(m)}
            onClick={() => handleTabChange(m)}
            className={`rounded-full border px-4 py-2 text-[13px] font-medium transition-colors ${
              selectedMethod === m
                ? 'border-brand-blue bg-brand-blue/5 text-brand-blue'
                : allowedMethods.includes(m)
                  ? 'border-[#e2e2e2] text-brand-gray-500 hover:border-brand-blue/40'
                  : 'cursor-not-allowed border-dashed border-[#e2e2e2] text-brand-gray-500 opacity-50'
            }`}
          >
            {methodLabel(m)}
          </button>
        ))}
      </div>
      {someNotSetUp && (
        <p className="text-[12px] text-brand-gray-500">
          Greyed-out options are not set up on your account. You can add them in your security
          settings after you sign in.
        </p>
      )}
      <p className="text-[14px] text-brand-gray-500">{methodDescription(selectedMethod)}</p>
      {beginError && <FormAlert variant="error">{beginError}</FormAlert>}
    </div>
  );

  return (
    <AuthLayout
      imgSrc={shellProps?.imgSrc ?? '/auth/church.jpg'}
      imgAlt={shellProps?.imgAlt ?? 'Church'}
      imgClassName={shellProps?.imgClassName}
      logoSrc={shellProps?.logoSrc}
      flat={shellProps?.flat}
    >
      {phase === 'passkey' ? (
        <div className="mx-auto flex w-full max-w-[460px] flex-col gap-6">
          {methodTabsHeader}
          <Button className="w-full" disabled={passkeyBusy} onClick={() => void handlePasskey()}>
            {passkeyBusy ? 'Waiting for your passkey…' : 'Use your passkey'}
          </Button>
          <Link href={loginHref} className="text-center text-[14px] font-medium text-brand-blue">
            Back to sign in
          </Link>
        </div>
      ) : phase === 'push_polling' ? (
        <div className="mx-auto flex w-full max-w-[460px] flex-col gap-6">
          {methodTabsHeader}
          <div className="flex items-center gap-3 rounded-[10px] border border-[#e0e0e0] px-4 py-4">
            <span className="size-5 animate-spin rounded-full border-2 border-brand-blue border-t-transparent" />
            <span className="text-[14px] text-[#555]">Waiting for push approval on your device…</span>
          </div>
        </div>
      ) : phase === 'waiting' ? (
        <div className="mx-auto flex w-full max-w-[460px] flex-col gap-6">
          {methodTabsHeader}
          <p className="text-[15px] text-[#888]">Starting verification…</p>
        </div>
      ) : (
        <OtpForm
          digits={6}
          onVerify={handleVerify}
          onResend={['OTP_EMAIL', 'OTP_SMS'].includes(selectedMethod) ? () => resend(selectedMethod) : undefined}
          header={methodTabsHeader}
          title="Two-step verification"
          footer={
            <p className="text-[15px] font-light">
              Remember your password?{' '}
              <Link href={loginHref} className="font-bold text-brand-orange">
                Sign in
              </Link>
            </p>
          }
        />
      )}
    </AuthLayout>
  );
}

function NoPendingSignIn() {
  return (
    <AuthLayout imgSrc="/auth/church.jpg" imgAlt="Church">
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-4">
        <h1 className="text-page-title">Nothing to verify</h1>
        <p className="text-[15px] font-light">
          Sign in to receive a verification code. To reset your password, use the link we
          email you.
        </p>
        <Link href="/auth/login" className="font-bold text-brand-orange">
          Sign in
        </Link>
        <Link href="/auth/forgot-password" className="font-medium text-brand-blue">
          Reset your password
        </Link>
      </div>
    </AuthLayout>
  );
}

function VerifyOtpPageInner({ shellProps }: { shellProps?: ShellProps }) {
  const params = useSearchParams();
  const mfaSessionId = params.get('mfa');
  const rawMethods = params.get('methods') ?? '';
  const primaryFactor = params.get('primary') ?? null;
  const nextPath = safeNextPath(params.get('next'));
  const rememberMe = params.get('remember') === '1';

  if (mfaSessionId) {
    const allowedMethods = rawMethods ? rawMethods.split(',').filter(Boolean) : ['TOTP'];

    return (
      <LoginMfaPage
        mfaSessionId={mfaSessionId}
        allowedMethods={allowedMethods}
        primaryFactor={primaryFactor || null}
        nextPath={nextPath}
        rememberMe={rememberMe}
        shellProps={shellProps}
      />
    );
  }

  return <NoPendingSignIn />;
}

export default function VerifyOTPPage({ shellProps }: { shellProps?: ShellProps } = {}) {
  return (
    <Suspense fallback={null}>
      <VerifyOtpPageInner shellProps={shellProps} />
    </Suspense>
  );
}
