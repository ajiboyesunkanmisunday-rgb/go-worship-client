import { LLMS_TEXT } from '@/lib/llms-text';
import { isSystemOwnerFrontendHost } from '@/lib/api/server';

/** Served on the platform's own addresses only, so a church's website does not carry it. */
export function GET(request: Request) {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
  if (!isSystemOwnerFrontendHost(host) && !host.startsWith('localhost')) {
    return new Response('Not found', { status: 404 });
  }
  return new Response(LLMS_TEXT, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
