import { SignInForm } from '@/components/auth/sign-in-form';

/**
 * Ministry (Tenant Admin) login page.
 *
 * Per go-worship-frontend-spec.md: TENANT admin/staff = username/password ONLY.
 */
export default function MinistryLoginPage() {
  return (
    <SignInForm
      redirectTo="/ministry/dashboard"
      mfaBasePath="/ministry"
      portalKind="ministry"
    />
  );
}
