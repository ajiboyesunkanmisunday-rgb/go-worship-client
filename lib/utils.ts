import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Returns `path` only when it stays on this site, so a crafted link cannot redirect elsewhere. */
export function safeNextPath(path: string | null): string | null {
  if (!path?.startsWith('/')) return null;
  const base = 'https://same-site.invalid';
  const url = new URL(path, base);
  // "/..//host" stays on this origin but leaves a path the next step could read as another site.
  return url.origin === base && !url.pathname.startsWith('//') ? path : null;
}

export function formatCurrency(
  amount: number,
  options: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: 'USD',
  },
  locale = 'en-US'
) {
  return new Intl.NumberFormat(locale, {
    ...options,
  }).format(amount);
}

/** An API code such as PAST_DUE as words: "Past due". */
export function codeLabel(code: string): string {
  return code.charAt(0) + code.slice(1).toLowerCase().replaceAll('_', ' ');
}

/** An amount in its own currency; an unknown currency code is shown as written. */
export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function formatAbbreviatedNumber(
  num: number,
  decimals: number = 1
): string {
  if (num === 0) return '0';

  const absNum = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  const units = [
    { value: 1e12, suffix: 'T' }, // Trillion
    { value: 1e9, suffix: 'B' }, // Billion
    { value: 1e6, suffix: 'M' }, // Million
    { value: 1e3, suffix: 'K' }, // Thousand
  ];

  for (const unit of units) {
    if (absNum >= unit.value) {
      const formatted = (absNum / unit.value).toFixed(decimals);
      const cleaned = parseFloat(formatted).toString();
      return `${sign}${cleaned}${unit.suffix}`;
    }
  }

  return num.toFixed(decimals).replace(/\.?0+$/, '');
}
