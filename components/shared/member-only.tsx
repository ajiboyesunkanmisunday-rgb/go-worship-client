import Link from 'next/link';
import { sessionRoles } from '@/lib/api/session-roles';
import { isStaffOnlyAccount, portalForRoles } from '@/lib/portal';

/** Shows its children to members, and tells an administrator why the page is not for them. */
export async function MemberOnly({ title, children }: { title: string; children: React.ReactNode }) {
  const roles = await sessionRoles();
  if (!isStaffOnlyAccount(roles)) return children;

  return (
    <section className="mx-auto flex max-w-[520px] flex-col items-center gap-3 rounded-[14px] bg-white p-8 text-center">
      <h1 className="text-[20px] font-bold">{title}</h1>
      <p className="text-[14px] text-brand-gray-500">
        You are signed in with an administrator account. Sign in with a church member account to use this page.
      </p>
      <Link
        href={portalForRoles(roles)}
        className="mt-3 inline-flex min-h-[44px] items-center rounded-[8px] bg-brand-blue px-6 text-[14px] font-medium text-white"
      >
        Go to the admin dashboard
      </Link>
    </section>
  );
}
