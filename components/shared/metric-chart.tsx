import type { MetricChart } from '@/lib/api/metric-chart';
import { cn } from '@/lib/utils';

const RADIUS = 19;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const width = (value: number, max: number) => `${max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0}%`;

/** Fits the 48px row of a dashboard stat card, so adding it does not change the card's size. */
export function MetricChartView({ chart, onBlue }: { chart: MetricChart; onBlue: boolean }) {
  const mark = onBlue ? 'bg-white' : 'bg-brand-blue';
  const track = onBlue ? 'bg-white/20' : 'bg-brand-blue/10';
  const muted = onBlue ? 'text-white/80' : 'text-brand-gray-500';

  if (chart.kind === 'share') {
    const fraction = chart.whole > 0 ? Math.max(0, Math.min(1, chart.part / chart.whole)) : 0;
    const percent = `${Math.round(fraction * 100)}%`;
    return (
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2" title={`${percent}, ${chart.caption}`}>
        <span className={cn('line-clamp-2 min-w-0 text-right text-[11px] leading-tight', muted)}>{chart.caption}</span>
        <svg viewBox="0 0 48 48" className="size-12 shrink-0" role="img" aria-label={`${percent}, ${chart.caption}`}>
          <circle cx="24" cy="24" r={RADIUS} fill="none" strokeWidth="7" className={onBlue ? 'stroke-white/20' : 'stroke-brand-blue/10'} />
          {fraction > 0 && (
            <circle
              cx="24"
              cy="24"
              r={RADIUS}
              fill="none"
              strokeWidth="7"
              strokeDasharray={`${fraction * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              transform="rotate(-90 24 24)"
              className={onBlue ? 'stroke-white' : 'stroke-brand-blue'}
            />
          )}
          <text x="24" y="27.5" textAnchor="middle" className={cn('text-[10px] font-semibold', onBlue ? 'fill-white' : 'fill-black')}>
            {percent}
          </text>
        </svg>
      </div>
    );
  }

  if (chart.kind === 'compare') {
    const max = Math.max(chart.value, chart.other.value);
    const text = `${chart.other.label}: ${chart.other.value.toLocaleString('en-US')}`;
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-1" role="img" aria-label={`${chart.value}, compared with ${text}`} title={text}>
        <span className={cn('h-2 rounded-full', track)}>
          <span className={cn('block h-full rounded-full', mark)} style={{ width: width(chart.value, max) }} />
        </span>
        <span className={cn('h-2 rounded-full', track)}>
          <span className={cn('block h-full rounded-full opacity-40', mark)} style={{ width: width(chart.other.value, max) }} />
        </span>
        <span className={cn('truncate text-[11px] leading-tight', muted)}>vs {text}</span>
      </div>
    );
  }

  const max = Math.max(...chart.points);
  return (
    <div className="flex h-10 min-w-0 flex-1 items-end gap-[2px]" role="img" aria-label={`Over time: ${chart.points.join(', ')}`}>
      {chart.points.map((point, i) => (
        <span
          key={i}
          title={point.toLocaleString('en-US')}
          className={cn('min-h-[2px] flex-1 rounded-t-[2px]', mark)}
          style={{ height: width(point, max) }}
        />
      ))}
    </div>
  );
}
