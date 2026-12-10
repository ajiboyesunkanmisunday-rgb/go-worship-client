import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { logout } from '@/lib/api/auth';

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
    router.push(signInPage);
  };
}
