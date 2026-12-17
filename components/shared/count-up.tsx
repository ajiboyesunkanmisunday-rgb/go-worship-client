'use client';

import { useEffect, useRef, useState } from 'react';

const NUMBER = /^(\D*?)(\d[\d,]*)(\.\d+)?(\D*)$/;

/** A figure that counts up to its value when it first appears or changes. Text that is not a number is shown as it is. */
export function CountUp({ value, duration = 700 }: { value: string; duration?: number }) {
  const match = NUMBER.exec(value);
  const target = match ? Number(match[2].replace(/,/g, '') + (match[3] ?? '')) : NaN;
  const decimals = match?.[3] ? match[3].length - 1 : 0;
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (Number.isNaN(target)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const begin = from.current;
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setShown(begin + (target - begin) * eased);
      if (progress < 1) frame = requestAnimationFrame(step);
      else from.current = target;
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  if (!match || Number.isNaN(target)) return <>{value}</>;
  const text = shown.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <span aria-label={value}>
      <span aria-hidden="true">
        {match[1]}
        {text}
        {match[4]}
      </span>
    </span>
  );
}
