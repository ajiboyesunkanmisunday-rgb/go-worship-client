'use client';

import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { StatCard } from '@/components/ministry/shared';
import { LoadingCard } from '@/components/ministry-admin/loading-card';
import { LoadError } from '@/components/shared/load-error';
import { Bar, BarChart, XAxis, YAxis } from 'recharts';
import { GroupsUnavailable } from './shared';
import { getTenantMembers } from '@/lib/api/tenant';
import { getUnifiedDashboard } from '@/lib/api/dashboard';
import { attendanceByMonth, last12MonthsLabel } from '@/lib/api/dashboard-metrics';
import { useLoad } from '@/lib/api/use-load';

const config = {
  value: { label: 'Attendance', color: 'var(--brand-blue)' },
} satisfies ChartConfig;

const loadYear = () => getUnifiedDashboard('LAST_365_DAYS', 'USD', 'ENGAGEMENT');

function AttendanceChart() {
  const year = useLoad(loadYear);

  if (year.failed) return <LoadError message="Attendance could not be loaded." onRetry={year.reload} />;
  if (!year.data) return <LoadingCard label="Loading attendance…" />;

  const months = attendanceByMonth(year.data);
  if (!months) {
    return (
      <p className="py-16 text-center text-[13px] text-brand-gray-500">
        No monthly attendance figures are available.
      </p>
    );
  }

  return (
    <ChartContainer config={config} className="h-[240px] w-full">
      <BarChart data={months} margin={{ top: 10, right: 8, bottom: 4, left: 4 }}>
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fontSize: 11 }}
          interval={0}
        />
        <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={40} allowDecimals={false} />
        <Bar
          dataKey="value"
          fill="var(--brand-blue)"
          radius={[6, 6, 0, 0]}
          barSize={22}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  );
}

export function EngagementContent() {
  const members = useLoad(getTenantMembers);
  const total = members.data?.length;
  const active = members.data?.filter((m) => m.status === 'Active').length;
  const score = total && active !== undefined ? `${Math.round((active / total) * 100)}%` : '—';

  return (
    <div className="flex flex-col gap-5">
      {members.failed && <LoadError message="Member figures could not be loaded." onRetry={members.reload} />}

      <div className="rounded-[14px] bg-white p-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_0.7fr]">
          <div>
            <p className="text-[22px] font-bold text-[#1a1a1a]">Engagement Score</p>
            <p className="text-[34px] font-bold text-brand-blue">{score}</p>
            <p className="text-[12px] text-brand-gray-500">Share of members with an active account</p>

            <div className="mt-6 mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[16px] font-bold text-[#1a1a1a]">Monthly attendance</p>
              <span className="rounded-[6px] bg-[#f2f2f2] px-3 py-1.5 text-[11px] text-brand-gray-500">
                {last12MonthsLabel()}
              </span>
            </div>
            <AttendanceChart />
          </div>

          <div className="flex flex-col gap-4">
            <StatCard title="Active Members" value={active === undefined ? '—' : String(active)} variant="blue" />
            <StatCard
              title="Inactive Members"
              value={total === undefined || active === undefined ? '—' : String(total - active)}
              variant="white"
            />
          </div>
        </div>
      </div>

      <GroupsUnavailable />
    </div>
  );
}
