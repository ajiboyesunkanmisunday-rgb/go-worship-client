import { RegisterChurchForm } from '@/components/auth/register-church-form';
import { PublicPageShell } from '@/components/church/public-page-shell';

export default function RegisterChurchPage() {
  return (
    <PublicPageShell>
      <RegisterChurchForm />
    </PublicPageShell>
  );
}
