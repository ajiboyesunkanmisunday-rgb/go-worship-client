import type { NextConfig } from 'next';

/**
 * The events/attendance portal (Figma board 239:15681, role "Ministry Admin")
 * used to live at /group-leader/*. It moved to /ministry-admin/* so that
 * /group-leader could host the real Group Leader portal (board 396:31326).
 * These redirects keep the old links working.
 *
 * NOTE: only the paths that actually moved are redirected — dashboard,
 * profile, login and the index still exist under /group-leader.
 */
const MOVED_TO_MINISTRY_ADMIN = [
  'events',
  'events/create',
  'check-in',
  'attendance',
  'registrations',
];

/**
 * Addresses the API, its emails and website templates use, mapped to the pages
 * here. Query strings are carried over.
 */
const API_ADDRESSES = [
  { source: '/give/:token', destination: '/c/:token' },
  { source: '/checkout/links/:token', destination: '/c/:token' },
  { source: '/give', destination: '/checkout' },
  { source: '/payment/status/:token', destination: '/payments/status?token=:token' },
  { source: '/login', destination: '/auth/login' },
  { source: '/forgot-password', destination: '/auth/forgot-password' },
  { source: '/reset-password', destination: '/auth/reset-password' },
  { source: '/activate', destination: '/first-login' },
  { source: '/register/tenant', destination: '/auth/register-church' },
  { source: '/register/customer', destination: '/auth/signup' },
  { source: '/guest/verify', destination: '/auth/guest' },
  { source: '/docs', destination: '/documentation' },
  { source: '/tenant/custom-domain', destination: '/ministry/custom-domain' },
];

const nextConfig: NextConfig = {
  reactStrictMode: false,
  // Emit a self-contained server bundle (.next/standalone) for Docker/DigitalOcean.
  output: 'standalone',
  experimental: {
    optimizePackageImports: ['lucide-react', 'recharts', 'date-fns'],
  },
  async redirects() {
    return [
      ...MOVED_TO_MINISTRY_ADMIN.map((path) => ({
        source: `/group-leader/${path}`,
        destination: `/ministry-admin/${path}`,
        permanent: false,
      })),
      ...API_ADDRESSES.map((address) => ({ ...address, permanent: false })),
      // The design's System sidebar has no "Subscriptions" item — plan and
      // subscription management lives under Plans & Billing. The nav entry was
      // removed; this keeps any old /system/subscriptions link working.
      {
        source: '/system/subscriptions',
        destination: '/system/plans',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
