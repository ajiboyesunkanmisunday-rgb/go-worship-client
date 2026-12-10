'use client';
import { Bar, BarChart, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { LoadError } from '@/components/shared/load-error';
import { cn, formatAbbreviatedNumber } from '@/lib/utils';
import { useState } from 'react';
import { formatGift, monthlyTotals, totalsByCurrency } from './giving-format';
import { useCompletedGifts } from './use-completed-gifts';

const chartConfig = {
  givings: {
    label: 'Amount Given',
    color: 'var(--brand-blue)',
  },
} satisfies ChartConfig;

export function GivingsChart() {
  const { state, reload } = useCompletedGifts();
  const [chosen, setChosen] = useState('');

  if (state.status === 'failed') {
    return <LoadError message="Your giving total could not be loaded." onRetry={reload} />;
  }

  const gifts = state.status === 'ready' ? state.gifts : [];
  const totals = totalsByCurrency(gifts);
  const currency = chosen || totals[0]?.currency || '';
  const total = totals.find((t) => t.currency === currency);

  return (
    <div className="w-full overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
      <div
        className={cn(
          'w-full bg-white rounded-[6px]',
          'p-4 sm:p-6 md:p-8 lg:p-10 xl:p-12',
          'pt-6 sm:pt-8 md:pt-10 lg:pt-12 xl:pt-14',
          'pb-6 sm:pb-8 md:pb-10 lg:pb-[30px] xl:pb-[40px]',
          'min-w-[600px] sm:min-w-0',
          'flex flex-col gap-4 sm:gap-6 md:gap-8'
        )}
      >
        <div className="w-full flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1 sm:gap-2">
            <p className="text-[12px] sm:text-[13px] md:text-[14px] font-medium leading-[150%]">
              Total Given
            </p>
            <h1 className="text-[24px] sm:text-[28px] md:text-[32px] lg:text-[36px] xl:text-[40px] font-bold leading-[100%] tracking-[0%] text-[#232323]">
              {state.status === 'loading'
                ? '—'
                : total
                  ? formatGift(total.total, total.currency)
                  : 'No gifts yet'}
            </h1>
          </div>
          {totals.length > 1 && (
            <label className="flex items-center gap-2 text-[13px]">
              Currency
              <select
                value={currency}
                onChange={(e) => setChosen(e.target.value)}
                className="h-9 rounded-[6px] border border-[#ddd] bg-white px-2"
              >
                {totals.map((t) => (
                  <option key={t.currency} value={t.currency}>{t.currency}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        <ChartContainer
          config={chartConfig}
          className="w-full h-[240px] sm:h-[260px] md:h-[280px]"
        >
          <BarChart
            accessibilityLayer
            data={currency ? monthlyTotals(gifts, currency) : []}
            margin={{
              top: 12,
              right: 12,
              bottom: 8,
              left: 8,
            }}
          >
            <XAxis
              dataKey="month"
              tickLine={{ strokeDasharray: '4 2' }}
              tickMargin={8}
              axisLine={{ strokeDasharray: '4 2' }}
              tick={{ fontSize: 11 }}
              className="text-[11px] sm:text-xs md:text-sm"
              interval={0}
            />

            <YAxis
              dataKey="amount"
              tickLine={{ strokeDasharray: '4 2' }}
              tickMargin={8}
              axisLine={{ strokeDasharray: '4 2' }}
              tickFormatter={(value) => formatAbbreviatedNumber(value)}
              orientation="right"
              tick={{ fontSize: 11 }}
              className="text-[11px] sm:text-xs md:text-sm"
              width={60}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value) => `${formatGift(value as number, currency)} Given`}
                />
              }
            />
            <Bar
              dataKey="amount"
              fill="var(--color-givings)"
              barSize={29}
            />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}
