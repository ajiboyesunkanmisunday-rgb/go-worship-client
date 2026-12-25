import { redirect } from 'next/navigation';

/** Only members create their own accounts, so the choice of account type is gone. */
export default function ChooseAccountPage() {
  redirect('/auth/signup/account-details');
}
