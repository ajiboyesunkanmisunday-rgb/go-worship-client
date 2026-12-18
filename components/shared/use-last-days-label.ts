import { useEffect, useState } from 'react';

const SHORT_DATE: Intl.DateTimeFormatOptions = { month: 'short', day: '2-digit' };

/**
 * "Nov 17 – Dec 17" for the last `days` days in the viewer's time zone. It is empty until the page
 * is in the browser, so the server's time zone never differs from what the viewer sees.
 */
export function useLastDaysLabel(days = 30): string {
  const [label, setLabel] = useState('');
  useEffect(() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - days);
    setLabel(`${start.toLocaleDateString('en-US', SHORT_DATE)} – ${end.toLocaleDateString('en-US', SHORT_DATE)}`);
  }, [days]);
  return label;
}
