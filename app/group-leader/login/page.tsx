import { redirect } from 'next/navigation';
import { pathWithQuery } from '@/lib/login-redirect';

/** Administrators, staff and members all sign in on one page. */
export default async function StaffLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  redirect(pathWithQuery('/auth/login', await searchParams));
}
