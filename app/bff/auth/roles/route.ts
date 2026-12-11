import { NextResponse } from 'next/server';
import { sessionRoles } from '@/lib/api/session-roles';

/** The signed-in user's roles, so the page offers only the portals the account can open. */
export async function GET() {
  return NextResponse.json(
    { roles: await sessionRoles() },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
