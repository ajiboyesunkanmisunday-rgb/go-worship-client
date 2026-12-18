import { useSyncExternalStore } from 'react';

const SHORT_DATE: Intl.DateTimeFormatOptions = { month: 'short', day: '2-digit' };

function lastDaysLabel(days: number): string {
  const end = new Date();
  const start = new Date(end);
  start.setDate(end.getDate() - days);
  return `${start.toLocaleDateString('en-US', SHORT_DATE)} – ${end.toLocaleDateString('en-US', SHORT_DATE)}`;
}

const never = () => () => {};

/**
 * "Nov 17 – Dec 17" for the last `days` days in the viewer's time zone. It is empty while the
 * server renders, so the server's time zone never differs from what the viewer sees.
 */
export function useLastDaysLabel(days = 30): string {
  return useSyncExternalStore(never, () => lastDaysLabel(days), () => '');
}
