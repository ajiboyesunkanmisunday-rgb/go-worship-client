import { cookies } from 'next/headers';
import { ACCESS_COOKIE } from '@/lib/api/server';
import { tokenRoles } from '@/lib/token-roles';

/** Roles of the signed-in user, read on the server. They decide what is shown. */
export async function sessionRoles(): Promise<string[]> {
  return tokenRoles((await cookies()).get(ACCESS_COOKIE)?.value);
}
