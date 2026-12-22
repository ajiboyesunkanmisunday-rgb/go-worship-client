export const ACCESS_COOKIE = 'gw_access';
export const REFRESH_COOKIE = 'gw_refresh';

export const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;

// COOKIE_SECURE=false lets Docker/localhost HTTP override the production default.
export const baseCookie = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === 'false' ? false : process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};
