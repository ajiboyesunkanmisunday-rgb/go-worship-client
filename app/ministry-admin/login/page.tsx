import { SignInForm } from '@/components/auth/sign-in-form';

export default function MinistryAdminLoginPage() {
  return (
    <SignInForm redirectTo="/ministry-admin/dashboard" mfaBasePath="/ministry-admin" portalKind="ministry" />
  );
}
