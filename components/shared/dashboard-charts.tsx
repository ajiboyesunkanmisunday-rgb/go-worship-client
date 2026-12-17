'use client';

import { useId, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, Cell, LabelList, Line, LineChart, Pie, PieChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarList } from '@/components/shared/dashboard-extras';
import {
  CHART_VIEW_LABELS,
  chartViews,
  defaultView,
  formatAmount,
  type ChartData,
  type ChartView,
} from '@/lib/api/dashboard-display';
import { cn } from '@/lib/utils';

const SLICE_COLORS = ['var(--brand-blue)', '#f59e0b', '#22a45d', '#8b5cf6', '#ec4899', '#0ea5e9', '#ef4444', '#94a3b8'];

const compact = (value: number) => value.toLocaleString('en-US', { notation: 'compact' });

const colorOf = (chart: ChartData, i: number) => (chart.colors ?? SLICE_COLORS)[i % (chart.colors ?? SLICE_COLORS).length];

function Swatch({ color }: { color: string }) {
  return <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />;
}

function Donut({ chart }: { chart: ChartData }) {
  const total = chart.points.reduce((sum, point) => sum + point.value, 0);
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-6">
      <div aria-hidden="true" className="relative size-[180px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={chart.points} dataKey="value" nameKey="label" innerRadius={60} outerRadius={86} isAnimationActive={false}>
              {chart.points.map((point, i) => (
                <Cell key={i} fill={colorOf(chart, i)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[22px] font-semibold leading-tight">
            {chart.unit === 'CURRENCY' ? compact(total) : formatAmount(total, chart.unit)}
          </span>
          <span className="text-[11px] text-brand-gray-500">Total</span>
        </div>
      </div>
      <ul className="flex min-w-[180px] flex-1 flex-col gap-2 text-[13px]">
        {chart.points.map((point, i) => (
          <li key={i} className="flex items-center gap-2">
            <Swatch color={colorOf(chart, i)} />
            <span className="min-w-0 flex-1 break-words">
              {point.label}
              {point.note && <span className="block text-[11px] text-brand-gray-500">{point.note}</span>}
            </span>
            <span className="font-medium">{formatAmount(point.value, chart.unit, chart.currency)}</span>
            <span className="w-10 text-right text-brand-gray-500">{Math.round((point.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One coloured column for each thing counted, named in a key below so long names fit any width. */
function CategoryColumns({ chart, heightClassName }: { chart: ChartData; heightClassName: string }) {
  const summary = chart.points
    .map((point) => `${point.label}: ${formatAmount(point.value, chart.unit, chart.currency)}`)
    .join(', ');
  return (
    <div role="img" aria-label={`${chart.title}. ${summary}`}>
      <ChartContainer config={{ value: { label: chart.title, color: 'var(--brand-blue)' } }} className={cn('mt-3 w-full', heightClassName)}>
        <BarChart data={chart.points} margin={{ top: 24, right: 8, bottom: 4, left: 8 }}>
          <XAxis dataKey="label" hide />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={44} minPointSize={3} isAnimationActive={false}>
            {chart.points.map((point, i) => (
              <Cell key={i} fill={colorOf(chart, i)} />
            ))}
            <LabelList dataKey="value" position="top" className="fill-[#333] text-[12px] font-medium" formatter={(value: unknown) => compact(Number(value))} />
          </Bar>
        </BarChart>
      </ChartContainer>
      <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px]">
        {chart.points.map((point, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <Swatch color={colorOf(chart, i)} />
            <span>
              {point.label}
              {point.note && <span className="text-brand-gray-500"> ({point.note})</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Plot({
  chart,
  view,
  color,
  heightClassName,
}: {
  chart: ChartData;
  view: ChartView;
  color: string;
  heightClassName: string;
}) {
  const summary = chart.points
    .map((point) => `${point.label}: ${formatAmount(point.value, chart.unit, chart.currency)}`)
    .join(', ');
  // An array, because recharts 2 does not see elements inside a fragment under React 19.
  const axes = [
    <XAxis key="x" dataKey="label" tickLine={false} axisLine={false} tickMargin={8} tick={{ fontSize: 11 }} interval="preserveStartEnd" />,
    <YAxis key="y" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={44} tickFormatter={compact} />,
    <ChartTooltip key="tooltip" content={<ChartTooltipContent />} />,
  ];
  const margin = { top: 8, right: 8, bottom: 4, left: 4 };
  const fillId = useId();

  return (
    <div role="img" aria-label={`${chart.title}. ${summary}`}>
      <ChartContainer config={{ value: { label: chart.title, color } }} className={cn('mt-3 w-full', heightClassName)}>
        {view === 'line' ? (
          <LineChart data={chart.points} margin={margin}>
            {axes}
            <Line dataKey="value" stroke={color} strokeWidth={2} dot={chart.points.length === 1} isAnimationActive={false} />
          </LineChart>
        ) : view === 'area' ? (
          <AreaChart data={chart.points} margin={margin}>
            <defs>
              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.85} />
                <stop offset="100%" stopColor={color} stopOpacity={0.1} />
              </linearGradient>
            </defs>
            {axes}
            <Area dataKey="value" stroke={color} strokeWidth={2} fill={`url(#${fillId})`} isAnimationActive={false} />
          </AreaChart>
        ) : (
          <BarChart data={chart.points} margin={margin}>
            {axes}
            <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={20} isAnimationActive={false} />
          </BarChart>
        )}
      </ChartContainer>
    </div>
  );
}

/** A titled chart with its own choice of chart type. */
export function ChartCard({
  chart,
  lines = false,
  color = 'var(--brand-blue)',
  headingClassName = 'text-[14px] font-semibold',
  heightClassName = 'h-[220px]',
  className,
}: {
  chart: ChartData;
  lines?: boolean;
  color?: string;
  headingClassName?: string;
  heightClassName?: string;
  className?: string;
}) {
  const [choice, setChoice] = useState<ChartView>();
  const views = chartViews(chart);
  const view = choice && views.includes(choice) ? choice : defaultView(chart, lines);

  return (
    <div className={cn('min-w-0 rounded-[14px] bg-white p-6', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={cn('min-w-0 break-words', headingClassName)}>{chart.title}</h2>
        <select
          value={view}
          onChange={(e) => setChoice(e.target.value as ChartView)}
          aria-label={`Chart type for ${chart.title}`}
          className="h-8 rounded-[8px] border border-[#e2e8f0] bg-white px-2 text-[12px] font-medium max-sm:h-10"
        >
          {views.map((option) => (
            <option key={option} value={option}>
              {CHART_VIEW_LABELS[option]}
            </option>
          ))}
        </select>
      </div>
      {view === 'bars' ? (
        <BarList
          items={chart.points.map((point, i) => ({ ...point, key: `${i}-${point.label}` }))}
          format={(value) => formatAmount(value, chart.unit, chart.currency)}
        />
      ) : view === 'donut' ? (
        <Donut chart={chart} />
      ) : view === 'columns' && chart.source !== 'time' ? (
        <CategoryColumns chart={chart} heightClassName={heightClassName} />
      ) : (
        <Plot chart={chart} view={view} color={color} heightClassName={heightClassName} />
      )}
    </div>
  );
}

export function ChartGrid({ charts, lines = false }: { charts: ChartData[]; lines?: boolean }) {
  return (
    <div className={cn('grid gap-4', charts.length > 1 && 'lg:grid-cols-2 lg:[&>*:last-child:nth-child(odd)]:col-span-2')}>
      {charts.map((chart) => (
        // Restyling starts each chart again from its new default.
        <ChartCard key={`${chart.id}-${lines}`} chart={chart} lines={lines} className="border border-[#e8e8e8]" />
      ))}
    </div>
  );
}
