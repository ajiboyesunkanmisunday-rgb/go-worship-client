/**
 * An address the API asks the browser to open, if it is safe to open: HTTPS, or
 * a page of this site. Anything else, such as a script address, gives null.
 */
export function secureAddress(address: string, page: string): string | null {
  try {
    const url = new URL(address, page);
    const safe = url.protocol === 'https:' || url.origin === new URL(page).origin;
    return safe ? url.href : null;
  } catch {
    return null;
  }
}

/** Leaves for the payment page the API names, and fails loudly if the address is unsafe. */
export function openPaymentPage(address: string): void {
  const safe = secureAddress(address, window.location.href);
  if (!safe) throw new Error('The payment page address is not secure, so it was not opened.');
  window.location.assign(safe);
}
