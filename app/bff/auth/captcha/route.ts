import { NextResponse, type NextRequest } from 'next/server';
import { captchaSettingFor } from '@/lib/api/church-captcha';
import { findVisitedChurch } from '@/lib/api/church-sign-in';

/** Tells a sign-in page whether the security check applies on the address it was opened on. */
export async function GET(req: NextRequest) {
  let domain: string | null;
  try {
    domain = (await findVisitedChurch(req))?.domain ?? null;
  } catch {
    return NextResponse.json({ message: 'Service temporarily unavailable. Please try again.' }, { status: 503 });
  }
  return NextResponse.json(await captchaSettingFor(domain), { headers: { 'Cache-Control': 'no-store' } });
}
