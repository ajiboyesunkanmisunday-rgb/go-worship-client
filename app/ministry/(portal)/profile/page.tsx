import { AccountProfile } from '@/components/profile/account-profile';

export default function MinistryProfilePage() {
  return <AccountProfile fallbackRole="Church administrator" withChurch />;
}
