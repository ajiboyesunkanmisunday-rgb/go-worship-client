import { NextRequest, NextResponse } from 'next/server';

/**
 * Route-protection middleware.
 *
 * Rules:
 *  1. Protected portal routes → redirect to their login page when both session
 *     cookies are absent. The access cookie lapses first, and the page's first
 *     API call renews it from the refresh cookie.
 *  2. Login / auth pages → redirect to the appropriate dashboard when the user
 *     already has a valid session cookie (avoids double login).
 *  3. BFF routes (/bff/*) are refused when another site sends a change, or one
 *     address tries a sign-in route too often; public assets pass through.
 */

import { deliverHeldRefresh } from '@/lib/deferred-refresh';
import { crossSiteChange, rateLimiter } from '@/lib/request-guard';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/session-cookie';

const retryAfter = rateLimiter();

/** The refusal for a call to /bff that should not reach its route, if any. */
function refusal(req: NextRequest): NextResponse | null {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (crossSiteChange(req.method, req.headers.get('origin'), host)) {
    return NextResponse.json({ message: 'This request came from another site.' }, { status: 403 });
  }
  const wait = req.method === 'POST' ? retryAfter(req.nextUrl.pathname, req.headers.get('x-real-ip')) : 0;
  if (!wait) return null;
  return NextResponse.json(
    { message: 'Too many attempts. Wait a minute and try again.' },
    { status: 429, headers: { 'Retry-After': String(wait) } }
  );
}

/** Each portal: { prefix, login, home } */
const PORTALS = [
  { prefix: '/system',         login: '/system/login',         home: '/system/dashboard' },
  { prefix: '/ministry',       login: '/ministry/login',       home: '/ministry/dashboard' },
  { prefix: '/sermon-admin',   login: '/sermon-admin/login',   home: '/sermon-admin/dashboard' },
  { prefix: '/group-leader',   login: '/group-leader/login',   home: '/group-leader/dashboard' },
  { prefix: '/ministry-admin', login: '/ministry-admin/login', home: '/ministry-admin/dashboard' },
  { prefix: '/dashboard',      login: '/auth/login',           home: '/dashboard' },
];

/** Public auth pages (unauthenticated required). */
const AUTH_PAGES = [
  '/auth/login',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/register-church',
  '/auth/guest',
  '/system/login',
  '/ministry/login',
  '/sermon-admin/login',
  '/group-leader/login',
  '/ministry-admin/login',
];

/**
 * Mid-login pages that must be reachable without a session cookie.
 * MFA completion happens after the first factor but before the session is set.
 */
const MFA_ROUTES = [
  '/auth/verify-otp',
  '/auth/mfa-enroll',
  '/system/verify-otp',
  '/system/mfa-enroll',
  '/ministry/verify-otp',
  '/ministry/mfa-enroll',
  '/sermon-admin/verify-otp',
  '/sermon-admin/mfa-enroll',
  '/group-leader/verify-otp',
  '/group-leader/mfa-enroll',
  '/ministry-admin/verify-otp',
  '/ministry-admin/mfa-enroll',
];

function route(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/bff/')) return refusal(req) ?? NextResponse.next();

  // Always pass static files and Next internals.
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/') ||
    pathname.includes('.') // static assets
  ) {
    return NextResponse.next();
  }

  // MFA completion pages are part of the login flow — allow regardless of session.
  if (MFA_ROUTES.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return NextResponse.next();
  }

  const hasSession = Boolean(req.cookies.get(ACCESS_COOKIE)?.value);

  // ── Authenticated user hitting a login / auth page ───────────────────────
  if (hasSession) {
    const isAuthPage = AUTH_PAGES.some(
      (p) => pathname === p || pathname.startsWith(p + '/')
    );
    if (isAuthPage) {
      // Find which portal's login this is and redirect to its home.
      const portal = PORTALS.find((p) => p.login === pathname || pathname.startsWith(p.login + '/'));
      const home = portal?.home ?? '/dashboard';
      return NextResponse.redirect(new URL(home, req.url));
    }
  }

  // ── Unauthenticated user hitting a protected portal route ─────────────────
  if (!hasSession && !req.cookies.get(REFRESH_COOKIE)?.value) {
    const portal = PORTALS.find(
      (p) => pathname === p.prefix ||
             pathname.startsWith(p.prefix + '/') &&
             // Don't intercept the login page itself
             !pathname.startsWith(p.login)
    );
    if (portal) {
      // Church portals share one sign-in page; only the platform portal has its own.
      const loginUrl = new URL(portal.prefix === '/system' ? portal.login : '/auth/login', req.url);
      loginUrl.searchParams.set('next', pathname + req.nextUrl.search);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export default function proxy(req: NextRequest) {
  const res = route(req);
  deliverHeldRefresh(req, res);
  return res;
}

export const config = {
  matcher: [
    /*
     * Match all paths EXCEPT:
     *  - _next/static (Next.js static files)
     *  - _next/image  (image optimisation)
     *  - favicon.ico, robots.txt, etc.
     * The middleware function itself further skips /bff/ and assets.
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|icons/|images/).*)',
  ],
};
