/**
 * What to show when a sign-in is refused. The platform's address only knows
 * platform accounts, so a church account is refused there even with the right
 * password.
 */
export function signInError(message: string, status: number, onPlatformAddress: boolean): string {
  if (status === 401 && onPlatformAddress) {
    return 'That email and password did not match. A church administrator signing in here for the first time on this device signs in once on the church’s own web address first, such as yourchurch.go-worship.com. Members and staff always use that address.';
  }
  return message;
}
