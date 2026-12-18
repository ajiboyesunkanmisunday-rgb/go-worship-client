import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { logout } from '@/lib/api/auth';
import { clearAllFormDrafts } from '@/lib/form-draft';

/** Signs out and goes to the sign-in page; stays put and says so if that fails. */
export function useSignOut(signInPage = '/auth/login') {
  const router = useRouter();

  return async () => {
    try {
      await logout();
    } catch {
      toast.error('You are still signed in. Check your connection and try again.');
      return;
    }
    clearAllFormDrafts(window.sessionStorage);
    router.push(signInPage);
  };
}
