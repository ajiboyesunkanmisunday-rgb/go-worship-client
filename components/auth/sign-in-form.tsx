'use client';
import { safeNextPath } from '@/lib/utils';
import { z } from 'zod';
import { AuthLayout } from '@/components/auth/layout';
import { ChurchAccountHint } from '@/components/auth/church-account-hint';
import { signInError } from '@/lib/sign-in-error';
import { ApiError } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { MessageIcon } from '@/icons/message';
import Image from 'next/image';
import { SubmitHandler, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { PasswordInput } from '@/components/ui/password-input';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState, useEffect } from 'react';
import { FormAlert } from '@/components/ui/form-alert';
import { portalForRoles, isRoleAllowedForPortal, type PortalKind } from '@/lib/portal';
import { executeRecaptcha } from '@/lib/recaptcha';
import { login, logout, googleLogin, getAuthStatus, getAuthRoutes, getPublicAuthCentralContext, startPublicAuthCentral, getPublicAuthCentralWorkspaceContext, getPublicAuthCentralCustomDomainContext } from '@/lib/api/auth';
import { GOOGLE_CLIENT_ID } from '@/lib/google-identity';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { useSiteContext } from '@/lib/site-context';
import { welcomeLine } from '@/lib/welcome-line';
import { createAccountHref } from '@/lib/header-links';
import { noteSignIn } from '@/lib/sign-in-method';
import { domainSetupReference } from '@/lib/domain-setup';
import { rememberActivationAccount } from '@/lib/activation-account';

const formSchema = z.object({
  // The API signs people in by email address or by username.
  email: z.string().trim().min(1, { message: 'Enter your email address or username' }),
  password: z.string().min(8, {
    message: 'Password must be at least 8 characters',
  }),
});

type FormSchema = z.infer<typeof formSchema>;

type Props = {
  /** Where to go after a successful sign in. */
  redirectTo?: string;
  /** Where the "Create an account" link points. Omit to hide member-facing links. */
  signupHref?: string;
  /** Force Google button off — use for TENANT_ADMIN / SYSTEM_OWNER portals. */
  disableGoogle?: boolean;
  /** Show a "Register your church" link — only relevant on the platform root login. */
  showRegisterChurch?: boolean;
  /** Override the left-panel background image (default: church photo). */
  imgSrc?: string;
  imgAlt?: string;
  /** CSS classes for the left-panel image. Defaults to 'object-cover mix-blend-hard-light'. */
  imgClassName?: string;
  /** Override the left-panel logo only (e.g. Leadremit logo for system login). Does not affect the form area logo. */
  logoSrc?: string;
  /** Override the subtitle below "Welcome Back" (defaults to org name from context). */
  subtitle?: string;
  /** Base path for MFA redirect, e.g. '/system'. Defaults to '/auth'. */
  mfaBasePath?: string;
  /** Hide the GoWorship brand logo above the form — use for SYSTEM_OWNER portals. */
  hideBrandLogo?: boolean;
  /** System/admin portal variant: full-bleed aside shell, centered form, system heading sizes. */
  flat?: boolean;
  /**
   * Role gate for this portal.  After a successful login the user's returned
   * roles are checked; if they don't match, the session is invalidated and an
   * error is shown.
   *   'system'   – SYSTEM_* roles only
   *   'ministry' – TENANT_* / ministry roles only (no system, no pure member)
   *   'member'   – everyone except SYSTEM_*
   * Omit to skip role gating (e.g. unauthenticated pages).
   */
  portalKind?: PortalKind;
};

function SignInFormInner({
  redirectTo = '/dashboard',
  signupHref,
  disableGoogle = false,
  showRegisterChurch = false,
  imgSrc,
  imgAlt,
  imgClassName,
  logoSrc,
  subtitle,
  mfaBasePath = '/auth',
  hideBrandLogo = false,
  flat = false,
  portalKind,
}: Props) {
  const { context } = useSiteContext();
  const subtitleText = subtitle ?? welcomeLine(context);
  const createAccount = createAccountHref(context, signupHref);

  const form = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '', password: '' },
  });

  const router = useRouter();
  const searchParams = useSearchParams();
  // Set by /first-login after consuming the invitation link.
  const tenantId = searchParams.get('tenant');
  const isFirstLogin = searchParams.get('firstLogin') === '1';
  // Google sign-in is for a church's members: never on administrators' pages, on the
  // platform's address or for someone arriving from an invitation.
  const showGoogle =
    !disableGoogle &&
    !tenantId &&
    context?.contextType === 'TENANT' &&
    (context.authentication?.customerGoogleLogin ?? true) &&
    Boolean(GOOGLE_CLIENT_ID);
  // The "Sign in" links all lead to the member page, so it points administrators on to theirs.
  const adminSignIn =
    portalKind !== 'member' || tenantId
      ? undefined
      : context?.contextType === 'TENANT'
        ? { href: '/ministry/login', question: 'Church administrator or staff?' }
        : context?.contextType === 'SYSTEM_OWNER'
          ? { href: '/system/login', question: 'Platform administrator?' }
          : undefined;
  // Set by the route proxy when an unauthenticated user is bounced to login.
  const nextPath = safeNextPath(searchParams.get('next') ?? searchParams.get('from'));
  // Extract as primitives so effects can use stable string deps instead of the
  // searchParams object reference, which changes on every render in Next.js 16.
  const reason = searchParams.get('reason');
  const ctxRef = searchParams.get('ctx');
  const [rememberMe, setRememberMe] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [sessionBanner, setSessionBanner] = useState<string | null>(null);

  // Prime auth infrastructure once on mount — none of these affect UI state.
  useEffect(() => {
    getAuthStatus().catch(() => {});
    getAuthRoutes().catch(() => {});
    getPublicAuthCentralWorkspaceContext(window.location.hostname).catch(() => {});
    getPublicAuthCentralCustomDomainContext().catch(() => {});
  }, []);

  // Set session-expiry banner and handle central-auth ?ctx= redirect.
  // Uses primitive string deps so this only re-runs when the actual param values change.
  useEffect(() => {
    if (reason === 'idle') {
      setSessionBanner('You were signed out due to inactivity. Please sign in again.');
    } else if (reason === 'unauthorized') {
      setSessionBanner('Your session has expired. Please sign in again.');
    }
    if (ctxRef) {
      const handoffFailed = () =>
        setFormError(
          'We could not continue your sign-in from the previous page. Sign in below, or go back and try again.'
        );
      getPublicAuthCentralContext(ctxRef)
        .then(async (ctx) => {
          if (!ctx.entryPoint) return handoffFailed();
          const { authenticationUrl } = await startPublicAuthCentral({
            entryPoint: ctx.entryPoint,
            returnPath: ctx.returnPath,
          });
          if (!authenticationUrl) return handoffFailed();
          window.location.replace(authenticationUrl);
        })
        .catch(handoffFailed);
    }
  }, [reason, ctxRef]);

  const handleGoogleSignIn = async (idToken: string) => {
    setFormError(null);
    setGoogleBusy(true);
    try {
      const captchaToken = await executeRecaptcha('google_login');
      if (!captchaToken) {
        setFormError('Security check failed. Please try again.');
        return;
      }
      const res = await googleLogin({ idToken, captchaToken, rememberMe });
      noteSignIn();
      if (res.activationRequired) {
        setFormError(
          res.message ??
            'Your account requires activation. Please check your email for a verification link.'
        );
        return;
      }
      if (res.mfaEnrollmentRequired) {
        const qs = new URLSearchParams({ enroll: '1' });
        if (res.mfaSessionId) qs.set('mfa', res.mfaSessionId);
        if (res.eligibleMethods?.length) qs.set('methods', res.eligibleMethods.join(','));
        if (nextPath) qs.set('next', nextPath);
        router.push(`${mfaBasePath}/mfa-enroll?${qs.toString()}`);
        return;
      }
      if (res.mfaRequired) {
        const qs = new URLSearchParams({ mfa: res.mfaSessionId ?? '' });
        if (res.allowedMethods?.length) qs.set('methods', res.allowedMethods.join(','));
        if (res.primaryFactor) qs.set('primary', res.primaryFactor);
        if (nextPath) qs.set('next', nextPath);
        if (rememberMe) qs.set('remember', '1');
        router.push(`${mfaBasePath}/verify-otp?${qs.toString()}`);
        return;
      }
      if (portalKind) {
        const gate = isRoleAllowedForPortal(res.roles, portalKind);
        if (!gate.allowed) {
          logout().catch(() => {});
          setFormError(gate.message);
          return;
        }
      }
      router.push(nextPath ?? (res.roles?.length ? portalForRoles(res.roles) : redirectTo));
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Google sign-in failed');
    } finally {
      setGoogleBusy(false);
    }
  };

  const onSubmit: SubmitHandler<FormSchema> = async (data) => {
    setFormError(null);

    setSubmitting(true);
    try {
      // reCAPTCHA v3: mint a fresh token per submit (no checkbox).
      const captchaToken = await executeRecaptcha('login');
      if (!captchaToken) {
        setFormError('Security check failed. Please try again.');
        setSubmitting(false);
        return;
      }

      const res = await login({
        ...data,
        captchaToken,
        rememberMe,
        tenantId,
        domainSetupReference: domainSetupReference(nextPath),
      });
      const rememberedMethod = noteSignIn(data.email);

      // First login on a temporary password — must set a real one now.
      if (res.passwordChangeRequired && res.challengeToken) {
        rememberActivationAccount(data.email);
        const qs = new URLSearchParams({ challenge: res.challengeToken });
        if (res.tenantId ?? tenantId) qs.set('tenant', (res.tenantId ?? tenantId)!);
        router.push(`/first-login/set-password?${qs.toString()}`);
        return;
      }

      // Account needs activation before it can log in.
      if (res.activationRequired) {
        setFormError(
          res.message ??
            'Your account requires activation. Please check your email for a verification link.'
        );
        return;
      }

      // Must enroll in MFA before continuing.
      if (res.mfaEnrollmentRequired) {
        const qs = new URLSearchParams({ enroll: '1' });
        if (res.mfaSessionId) qs.set('mfa', res.mfaSessionId);
        if (res.eligibleMethods?.length) qs.set('methods', res.eligibleMethods.join(','));
        if (nextPath) qs.set('next', nextPath);
        router.push(`${mfaBasePath}/mfa-enroll?${qs.toString()}`);
        return;
      }

      if (res.mfaRequired) {
        const qs = new URLSearchParams({ mfa: res.mfaSessionId ?? '' });
        if (res.allowedMethods?.length) qs.set('methods', res.allowedMethods.join(','));
        const preferred = res.primaryFactor ?? rememberedMethod;
        if (preferred) qs.set('primary', preferred);
        if (nextPath) qs.set('next', nextPath);
        if (rememberMe) qs.set('remember', '1');
        router.push(`${mfaBasePath}/verify-otp?${qs.toString()}`);
        return;
      }
      // Honour ?next= from the route proxy, then role-based routing, then
      // the page's own redirectTo default.
      if (portalKind) {
        const gate = isRoleAllowedForPortal(res.roles, portalKind);
        if (!gate.allowed) {
          logout().catch(() => {});
          setFormError(gate.message);
          return;
        }
      }
      router.push(nextPath ?? (res.roles?.length ? portalForRoles(res.roles) : redirectTo));
    } catch (e) {
      setFormError(
        signInError(
          e instanceof Error ? e.message : 'Sign in failed',
          e instanceof ApiError ? e.status : 0,
          context?.contextType === 'SYSTEM_OWNER' && portalKind !== 'system' && !tenantId
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout imgSrc={imgSrc} imgAlt={imgAlt ?? 'Church'} logoSrc={logoSrc} imgClassName={imgClassName} flat={flat}>
      {sessionBanner && (
        <FormAlert variant="warning" className="mx-auto mb-4 w-full max-w-[430px]">{sessionBanner}</FormAlert>
      )}
      {isFirstLogin && (
        <FormAlert variant="info" className="mx-auto mb-4 w-full max-w-[430px]">
          Enter the temporary password from your invitation email to continue setting up your account.
        </FormAlert>
      )}
      <div className={`mx-auto flex w-full flex-col ${flat ? 'max-w-[430px] items-center gap-7' : 'max-w-[460px] items-start gap-6 lg:items-center'}`}>
        {!hideBrandLogo && (
          <Image
            src="/auth/infinity-blue.svg"
            alt="Go Worship"
            width={64}
            height={22}
            className="h-[22px] w-[64px]"
          />
        )}

        <div className={`flex flex-col gap-2 ${flat ? 'items-center text-center' : 'items-start text-left lg:items-center lg:text-center'}`}>
          <h1 className={`flex items-center gap-2 font-bold ${flat ? 'text-[32px] -tracking-[0.02em] lg:text-[38px]' : 'text-[28px] -tracking-[0.03em] lg:text-[40px]'}`}>
            Welcome Back
            {flat ? (
              <span className="text-[28px] lg:text-[32px]" aria-hidden="true">👋</span>
            ) : (
              <Image
                src="/auth/wave.png"
                alt=""
                width={32}
                height={32}
                className="size-[28px] lg:size-[32px]"
              />
            )}
          </h1>
          <p className={`max-w-[320px] font-poppins text-[16px] font-light lg:text-[17px] ${flat ? 'text-brand-black/85' : ''}`}>
            {subtitleText}
          </p>
        </div>

        <Form {...form}>
          <form
            className="flex w-full flex-col gap-5"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[15px] font-bold lg:text-[16px]">
                    Email or username
                  </FormLabel>
                  <FormControl>
                    <InputGroup className="h-[52px]">
                      <InputGroupInput
                        type="text"
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="@ Email or username"
                        {...field}
                      />
                      <InputGroupAddon align="inline-end">
                        <MessageIcon className="size-[20px]" />
                      </InputGroupAddon>
                    </InputGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[15px] font-bold lg:text-[16px]">
                    Password
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder="Password (min. 8 character)"
                      containerProps={{ className: 'h-[52px]' }}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex w-full items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="remember-me"
                  checked={rememberMe}
                  onCheckedChange={(v) => setRememberMe(v === true)}
                />
                <Label htmlFor="remember-me" className="text-[15px] font-normal">
                  Remember me
                </Label>
              </div>

              <Link
                href="/auth/forgot-password"
                className="text-[15px] font-medium text-brand-blue"
              >
                Forgot Password?
              </Link>
            </div>

            {/* reCAPTCHA v3 is invisible — the token is minted on submit,
                so there is no widget here. */}
            {formError && <FormAlert variant="error">{formError}</FormAlert>}

            <Button
              size="lg"
              className="h-[52px] w-full"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>

            {showGoogle && (
              <>
                <div className="flex w-full items-center justify-center gap-4">
                  <div className="h-px w-full bg-brand-gray-300" />
                  <span className="text-[15px] text-black">or</span>
                  <div className="h-px w-full bg-brand-gray-300" />
                </div>

                <GoogleSignInButton onCredential={handleGoogleSignIn} />
                {googleBusy && (
                  <p role="status" className="w-full text-center text-[13px] text-brand-gray-500">Signing in…</p>
                )}
              </>
            )}

            {signupHref && (
              <p className="text-[15px] font-light">
                Don&apos;t have any?{' '}
                <Link href={createAccount} className="font-bold text-brand-orange">
                  Create an account
                </Link>
              </p>
            )}

            {showRegisterChurch && (
              <p className="text-center text-[14px] font-light text-brand-gray-500">
                Running a church?{' '}
                <Link
                  href="/auth/register-church"
                  className="font-medium text-brand-blue hover:underline"
                >
                  Register your church
                </Link>
              </p>
            )}

            {adminSignIn && (
              <p className="text-center text-[14px] font-light text-brand-gray-500">
                {adminSignIn.question}{' '}
                <Link href={adminSignIn.href} className="font-medium text-brand-blue hover:underline">
                  Sign in here
                </Link>
              </p>
            )}

            {!tenantId && <ChurchAccountHint action="Sign in" who="Church administrator, member or staff" />}

            {portalKind === 'member' && context?.contextType === 'TENANT' && (
              <p className="text-center text-[14px] font-light text-brand-gray-500">
                Just browsing?{' '}
                <Link href="/auth/guest" className="font-medium text-brand-blue hover:underline">
                  Continue as guest
                </Link>
              </p>
            )}
          </form>
        </Form>
      </div>
    </AuthLayout>
  );
}

/**
 * Wrapped in Suspense because the inner form reads `?tenant` via
 * useSearchParams, which otherwise opts every login route out of prerendering.
 */
export function SignInForm(props: Props) {
  return (
    <Suspense fallback={null}>
      <SignInFormInner {...props} />
    </Suspense>
  );
}

/** Ministry/Tenant-Admin login — identical to SignInForm but Google is always disabled. */
export function MinistrySignInForm(props: Omit<Props, 'disableGoogle'>) {
  return <SignInForm {...props} disableGoogle />;
}
