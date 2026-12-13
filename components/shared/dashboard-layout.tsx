'use client';

/** The pieces the church and platform dashboards share (Figma 400:32562 and 686:28939). */
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ChartCard, ChartGrid } from '@/components/shared/dashboard-charts';
import { SectionExtras } from '@/components/shared/dashboard-extras';
import { LoadError } from '@/components/shared/load-error';
import { SortToggle } from '@/components/shared/sort-toggle';
import { getUnifiedDashboard, type DashboardSection } from '@/lib/api/dashboard';
import {
  breakdownCharts,
  comparisonCharts,
  metricCaption,
  seriesCharts,
  type ChartData,
} from '@/lib/api/dashboard-display';
import { useLoad } from '@/lib/api/use-load';
import type { DashboardPortal } from '@/lib/dashboard-links';
import { cn } from '@/lib/utils';

const FAMILY_LABELS: Record<string, string> = {
  ENGAGEMENT: 'Engagement',
  FINANCE: 'Finance',
  COMMUNICATIONS: 'Communications',
  PLATFORM: 'Platform',
  TENANT_OPERATIONS: 'Tenant Operations',
  CONTENT: 'Content',
  SECURITY: 'Security',
  GUEST_SELF_SERVICE: 'Guest Self Service',
  CUSTOMER_SELF_SERVICE: 'Customer Self Service',
  CAMPUS_OPERATIONS: 'Campus Operations',
};

const DEFAULT_FAMILIES = Object.keys(FAMILY_LABELS);

const PANEL = 'rounded-[14px] border border-[#dfdfdf] bg-white p-5 sm:p-6';

/** The dashboard of the view the reader has chosen. */
export function useDashboardView(initial: string, portal: 'system' | 'tenant') {
  const [family, setFamily] = useState(initial);
  const load = useCallback(
    () => getUnifiedDashboard('LAST_30_DAYS', 'USD', family.toUpperCase().replace(/ /g, '_'), portal),
    [family, portal]
  );
  const { data, loading, failed, reload } = useLoad(load);

  return {
    family,
    // The reload marks the previous view's figures as out of date while the new ones arrive.
    choose: (next: string) => {
      setFamily(next);
      reload();
    },
    families: data?.availableFamilies.length ? data.availableFamilies : DEFAULT_FAMILIES,
    sections: data?.rawSections ?? [],
    alerts: data?.alerts ?? [],
    access: data?.access,
    loading,
    failed,
    reload,
  };
}

export function formatCount(value: number | string): string {
  if (typeof value === 'string' && value) return value;
  return value ? Number(value).toLocaleString() : '0';
}

export function metricValue(metric: DashboardSection['metrics'][number]) {
  const unavailable = metric.status === 'NOT_AVAILABLE' || metric.status === 'UNAVAILABLE';
  return {
    value: unavailable ? 'NOT AVAILABLE' : metric.formattedValue || formatCount(metric.value),
    unavailable,
  };
}

export function DashboardHeader({
  title,
  subtitle,
  children,
}: {
  title: React.ReactNode;
  subtitle: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-normal tracking-[-0.02em] lg:text-[32px]">{title}</h1>
        <p className="mt-1 text-[15px] font-light text-[#3e3e3e]">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function ViewSelect({
  families,
  value,
  onChange,
}: {
  families: string[];
  value: string;
  onChange: (family: string) => void;
}) {
  return (
    <select
      aria-label="Dashboard view"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 rounded-[6px] border border-[#cdcdcd] bg-white px-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
    >
      {families.map((family) => (
        <option key={family} value={family}>
          {FAMILY_LABELS[family] ?? family}
        </option>
      ))}
    </select>
  );
}

const TONES = {
  brand: 'text-white',
  grey: 'bg-[#f4f4f4]',
  mint: 'bg-[#f4ffed]',
  teal: 'bg-[#f2fbfa]',
  ice: 'bg-[#f8fbff]',
  rose: 'bg-[#fff5fd]',
  peach: 'bg-[#fff6ef]',
};

export type Tone = keyof typeof TONES;

export function HeadlineCard({
  label,
  value,
  caption,
  tone,
  valueClassName,
}: {
  label: string;
  value: string;
  caption?: string;
  tone: Tone;
  valueClassName?: string;
}) {
  return (
    <div
      className={cn('flex min-h-[148px] min-w-0 flex-col justify-between gap-2 rounded-[15px] p-4 sm:p-5', TONES[tone])}
      style={
        tone === 'brand'
          ? { backgroundImage: 'linear-gradient(-32deg, var(--brand-blue) 4%, color-mix(in srgb, var(--brand-blue) 65%, white) 128%)' }
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 font-poppins text-[14px] sm:text-[16px]">{label}</p>
        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white sm:size-11">
          <ArrowUpRight className="size-5 text-[#333]" />
        </span>
      </div>
      <p
        className={cn(
          'break-words font-semibold leading-tight',
          value.length > 9 ? 'text-[22px]' : 'text-[30px] sm:text-[36px]',
          tone !== 'brand' && valueClassName
        )}
      >
        {value}
      </p>
      <p className="min-h-[16px] font-poppins text-[11px] font-light">{caption}</p>
    </div>
  );
}

export function CardSkeletons({ className }: { className: string }) {
  return (
    <div role="status" aria-label="Loading" className={className}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-[148px] animate-pulse rounded-[15px] bg-white" />
      ))}
    </div>
  );
}

/** A chart of figures over time, or a panel saying why there is none. */
export function TrendPanel({
  chart,
  loading,
  failed,
  onRetry,
  lines,
  empty,
}: {
  /** Said when there is nothing to draw. */
  empty: string;
  chart: ChartData;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  lines?: boolean;
}) {
  if (!loading && !failed && chart.points.length > 0) {
    return (
      <ChartCard
        key={String(lines)}
        chart={chart}
        lines={lines}
        headingClassName="text-[20px]"
        heightClassName="h-[240px]"
        className="border border-[#dfdfdf]"
      />
    );
  }
  return (
    <div className={cn(PANEL, 'flex min-w-0 flex-col')}>
      <h2 className="text-[20px]">{chart.title}</h2>
      {failed ? (
        <LoadError className="mt-4" message={`${chart.title} could not be loaded.`} onRetry={onRetry} />
      ) : (
        <p className="flex min-h-[200px] flex-1 items-center justify-center text-center text-[13px] text-brand-gray-500">
          {loading ? 'Loading…' : empty}
        </p>
      )}
    </div>
  );
}

export type ActivityItem = {
  key: string;
  title: string;
  detail?: string;
  /** Milliseconds, for ordering; 0 when unknown. */
  at: number;
  when: string;
  status?: { label: string; className: string };
};

export function ActivityPanel({
  items,
  loading,
  failed,
  onRetry,
  href,
}: {
  items: ActivityItem[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  href: string;
}) {
  const [newest, setNewest] = useState(true);
  const shown = [...items].sort((a, b) => (newest ? b.at - a.at : a.at - b.at)).slice(0, 5);

  return (
    <div className={cn(PANEL, 'flex min-w-0 flex-col')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold text-brand-blue">Recent Activity</h2>
        <SortToggle newest={newest} onChange={setNewest} />
      </div>
      {failed ? (
        <LoadError className="mt-4" message="Recent activity could not be loaded." onRetry={onRetry} />
      ) : loading ? (
        <p role="status" className="mt-6 text-[13px] text-brand-gray-500">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="mt-6 text-[13px] text-brand-gray-500">No recent activity.</p>
      ) : (
        <ul className="mt-5 flex flex-col gap-4 font-poppins text-[12px]">
          {shown.map((item) => (
            <li key={item.key} className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="break-words">{item.title}</p>
                {item.detail && <p className="break-words text-brand-gray-500">{item.detail}</p>}
              </div>
              <span className="shrink-0 whitespace-nowrap">{item.when}</span>
              {item.status && <span className={cn('shrink-0', item.status.className)}>{item.status.label}</span>}
            </li>
          ))}
        </ul>
      )}
      <Link href={href} className="mx-auto mt-auto rounded-full bg-brand-blue px-5 py-1.5 text-[11px] text-white no-underline">
        View all
      </Link>
    </div>
  );
}

/** Everything in the chosen view that does not head the page: figures, shortcuts, tables and charts. */
export function MoreFigures({
  sections,
  headline,
  subtitles,
  portal,
  lines,
  omitSeries,
}: {
  sections: DashboardSection[];
  /** Codes of the figures already shown at the top. */
  headline: string[];
  subtitles: Record<string, string>;
  portal: DashboardPortal;
  lines?: boolean;
  /** The series drawn at the top, so it is not drawn twice. */
  omitSeries?: string;
}) {
  return sections.map((section) => {
    const metrics = section.metrics.filter((m) => !headline.includes(m.code));
    const charts = [
      ...seriesCharts({ ...section, series: section.series.filter((s) => s.code !== omitSeries) }),
      ...breakdownCharts(section),
    ];
    const comparisons = comparisonCharts(section);
    const hasExtras = section.tables.length > 0 || section.actions.length > 0;
    if (metrics.length === 0 && charts.length === 0 && comparisons.length === 0 && !hasExtras) return null;

    return (
      <section key={section.type} className="flex flex-col gap-4">
        <div>
          <h2 className="text-[17px] font-semibold text-brand-blue">{section.title}</h2>
          {subtitles[section.type] && <p className="mt-0.5 text-[13px] text-brand-gray-500">{subtitles[section.type]}</p>}
        </div>
        {metrics.length > 0 && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {metrics.map((metric) => {
              const { value, unavailable } = metricValue(metric);
              return (
                <div key={metric.code} className="min-w-0 rounded-[10px] bg-white p-4">
                  <p className="font-poppins text-[13px]">{metric.label}</p>
                  <p className="mt-1 break-words text-[22px] font-semibold text-brand-blue">{value}</p>
                  {!unavailable && (
                    <p className="font-poppins text-[11px] font-light text-brand-gray-500">
                      {metricCaption(metric, section.metrics)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <SectionExtras section={{ ...section, breakdowns: [] }} portal={portal} />
        {charts.length > 0 && <ChartGrid charts={charts} lines={lines} />}
        {comparisons.length > 0 && (
          <details>
            <summary className="w-fit cursor-pointer text-[13px] font-medium text-brand-blue">Compare figures</summary>
            <div className="mt-3">
              <ChartGrid charts={comparisons} lines={lines} />
            </div>
          </details>
        )}
      </section>
    );
  });
}
