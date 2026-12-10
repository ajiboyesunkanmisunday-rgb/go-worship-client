import { Area, AreaChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';

const chartConfig = {
  value: { label: 'Giving', color: '#5a4fe0' },
} satisfies ChartConfig;

export function GivingTrendChart({ data }: { data: { month: string; value: number }[] }) {
  if (data.length === 0) {
    return (
      <p className="flex h-[260px] items-center justify-center text-[13px] text-brand-gray-500">
        No giving trend is available for this view.
      </p>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="mt-4 h-[260px] w-full">
      <AreaChart data={data} margin={{ top: 10, right: 8, bottom: 4, left: 4 }}>
        <defs>
          <linearGradient id="sysGivingFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5a4fe0" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#5a4fe0" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tick={{ fontSize: 11 }} interval={0} />
        <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={40} />
        <Area type="monotone" dataKey="value" stroke="#5a4fe0" strokeWidth={2} fill="url(#sysGivingFill)" />
      </AreaChart>
    </ChartContainer>
  );
}
