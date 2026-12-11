/**
 * What to show when a sign-in is refused. The platform's address only knows
 * platform accounts, so a church account is refused there even with the right
 * password.
 */
export function signInError(message: string, status: number, onPlatformAddress: boolean): string {
  if (status === 401 && onPlatformAddress) {
    return 'No account here matches that email and password. A church account signs in on the church’s own web address, such as yourchurch.go-worship.com.';
  }
  return message;
}
