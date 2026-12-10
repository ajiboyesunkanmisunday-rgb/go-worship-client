'use client';

import { Bar, BarChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { LoadError } from '@/components/shared/load-error';
import { EventsTable, StatCard } from './shared';
import { LoadingCard } from './loading-card';
import { getTenantEvents } from '@/lib/api/tenant';
import { getUnifiedDashboard } from '@/lib/api/dashboard';
import { attendanceByMonth, last12MonthsLabel, metricValue } from '@/lib/api/dashboard-metrics';
import { useLoad } from '@/lib/api/use-load';

const chartConfig = {
  value: { label: 'Attendance', color: 'var(--brand-blue)' },
} satisfies ChartConfig;

const loadYear = () => getUnifiedDashboard('LAST_365_DAYS', 'USD', 'ENGAGEMENT');
const loadToday = () => getUnifiedDashboard('TODAY', 'USD', 'ENGAGEMENT');

export function AttendanceContent() {
  const events = useLoad(getTenantEvents);
  const year = useLoad(loadYear);
  const today = useLoad(loadToday);

  const months = year.data ? attendanceByMonth(year.data) : null;
  const totalAttendance = months?.reduce((sum, m) => sum + m.value, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-[15px] bg-white p-6 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[24px] font-medium">Attendance</h2>
              <p className="text-[32px] font-bold text-brand-blue">{totalAttendance?.toLocaleString() ?? '—'}</p>
            </div>
            <span className="rounded-[6px] bg-[#f4f7ff] px-3 py-1.5 text-[12px] text-brand-gray-500">
              {last12MonthsLabel()}
            </span>
          </div>
          {year.failed ? (
            <LoadError message="Attendance could not be loaded." onRetry={year.reload} />
          ) : !year.data ? (
            <LoadingCard label="Loading attendance…" />
          ) : !months ? (
            <p className="py-16 text-center text-[13px] text-brand-gray-500">
              No monthly attendance figures are available.
            </p>
          ) : (
            <ChartContainer config={chartConfig} className="h-[280px] w-full">
              <BarChart data={months} margin={{ top: 12, right: 8, bottom: 8, left: 8 }}>
                <XAxis
                  dataKey="month"
                  tickLine={{ strokeDasharray: '4 2' }}
                  axisLine={{ strokeDasharray: '4 2' }}
                  tickMargin={8}
                  tick={{ fontSize: 11 }}
                  interval={0}
                />
                <YAxis
                  orientation="right"
                  tickLine={{ strokeDasharray: '4 2' }}
                  axisLine={{ strokeDasharray: '4 2' }}
                  tick={{ fontSize: 11 }}
                  width={44}
                  allowDecimals={false}
                />
                <Bar dataKey="value" fill="var(--color-value)" barSize={26} />
              </BarChart>
            </ChartContainer>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <StatCard
            title="Registrations, 12 months"
            value={metricValue(year.data, 'REGISTRATIONS')}
            variant="purple"
          />
          <StatCard title="Check-ins Today" value={metricValue(today.data, 'CHECKED_IN')} />
          {today.failed && <LoadError message="Today's check-ins could not be loaded." onRetry={today.reload} />}
        </div>
      </div>

      <EventsTable title="Events" events={events} />
    </div>
  );
}
