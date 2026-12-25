import type { LoginResponse } from './api/auth';
import { isRoleAllowedForPortal, portalForRoles, type PortalKind } from './portal.ts';

export type NextStepOptions = {
  mfaBasePath: string;
  /** Page the person was heading to before signing in. */
  nextPath: string | null;
  rememberMe: boolean;
  /** Code method remembered for this account, used when the API names none. */
  rememberedMethod?: string | null;
  portalKind?: PortalKind;
  redirectTo: string;
};

export type NextStep =
  | { kind: 'go'; href: string }
  | { kind: 'message'; message: string }
  /** The account may not use this page; the session has to be ended. */
  | { kind: 'denied'; message: string };

/** What a successful first step of signing in leads to: a code, an activation notice or the portal. */
export function nextStepAfterSignIn(res: LoginResponse, options: NextStepOptions): NextStep {
  const { mfaBasePath, nextPath, rememberMe, rememberedMethod, portalKind, redirectTo } = options;

  if (res.activationRequired) {
    return {
      kind: 'message',
      message:
        res.message ??
        'Your account requires activation. Please check your email for a verification link.',
    };
  }

  if (res.mfaEnrollmentRequired) {
    const query = new URLSearchParams({ enroll: '1' });
    if (res.mfaSessionId) query.set('mfa', res.mfaSessionId);
    if (res.eligibleMethods?.length) query.set('methods', res.eligibleMethods.join(','));
    if (nextPath) query.set('next', nextPath);
    return { kind: 'go', href: `${mfaBasePath}/mfa-enroll?${query}` };
  }

  if (res.mfaRequired) {
    const query = new URLSearchParams({ mfa: res.mfaSessionId ?? '' });
    if (res.allowedMethods?.length) query.set('methods', res.allowedMethods.join(','));
    const preferred = res.primaryFactor ?? rememberedMethod;
    if (preferred) query.set('primary', preferred);
    if (nextPath) query.set('next', nextPath);
    if (rememberMe) query.set('remember', '1');
    return { kind: 'go', href: `${mfaBasePath}/verify-otp?${query}` };
  }

  if (portalKind) {
    const gate = isRoleAllowedForPortal(res.roles, portalKind);
    if (!gate.allowed) return { kind: 'denied', message: gate.message };
  }

  return { kind: 'go', href: nextPath ?? (res.roles?.length ? portalForRoles(res.roles) : redirectTo) };
}
