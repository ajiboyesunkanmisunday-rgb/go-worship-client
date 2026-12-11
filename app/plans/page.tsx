import Link from 'next/link';
import { PublicPageShell } from '@/components/church/public-page-shell';

/** The API shows plans and prices only to a signed-in church administrator. */
export default function PlansPage() {
  return (
    <PublicPageShell heading={{ eyebrow: 'For churches', title: 'Subscription plans' }}>
      <div className="mx-auto max-w-2xl rounded-[20px] bg-white p-8 text-center shadow-sm sm:p-12">
        <p className="text-[17px] leading-relaxed text-[#555]">
          Church administrators can see the available plans and prices in Settings after signing in on
          their church&apos;s own web address.
        </p>
        <Link
          href="/auth/register-church"
          className="mt-8 inline-flex h-12 items-center rounded-full bg-brand-blue px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-90"
        >
          Register your church
        </Link>
      </div>
    </PublicPageShell>
  );
}
