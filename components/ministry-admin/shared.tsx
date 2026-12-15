import { cn } from '@/lib/utils';
import { SectionHeading } from '@/components/shared/section-heading';
import { LoadError } from '@/components/shared/load-error';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import type { TenantEvent } from '@/lib/api/tenant';
import type { Load } from '@/lib/api/use-load';
import { LoadingCard } from './loading-card';
import { ArrowUpRight, CheckSquare, NotebookText, Plus } from 'lucide-react';
import Link from 'next/link';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';

export function StatCard({
  title,
  value,
  variant = 'light',
  trend,
}: {
  title: string;
  value: string;
  variant?: 'light' | 'purple';
  trend?: number[];
}) {
  const purple = variant === 'purple';
  const sparkData = (trend && trend.length > 1) ? trend.map((v) => ({ v })) : null;
  const sparkColor = purple ? 'rgba(255,255,255,0.8)' : 'var(--brand-blue)';

  return (
    <div
      className={cn(
        'relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[18px] p-6',
        purple ? 'text-white' : 'bg-white'
      )}
      style={
        purple
          ? { backgroundImage: 'linear-gradient(-34deg, #460e70 3.7%, #454ae3 128%)' }
          : undefined
      }
    >
      <div className="flex items-start justify-between">
        <p
          className={cn(
            'font-poppins text-[19px]',
            purple ? 'text-white' : 'text-[#333]'
          )}
        >
          {title}
        </p>
        <span
          className={cn(
            'flex size-[52px] shrink-0 items-center justify-center rounded-full',
            purple ? 'bg-white/15' : 'bg-brand-blue/10'
          )}
        >
          <ArrowUpRight
            className={cn('size-6', purple ? 'text-white' : 'text-brand-blue')}
          />
        </span>
      </div>
      {sparkData && (
        <div className="pointer-events-none h-[48px] w-full overflow-hidden">
          <ResponsiveContainer width="100%" height={48}>
            <AreaChart data={sparkData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={`ma-${title.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={sparkColor} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={sparkColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={sparkColor}
                strokeWidth={1.5}
                fill={`url(#ma-${title.replace(/\s+/g, '')})`}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      {!sparkData && <span />}
      <p
        className={cn(
          'text-[48px] font-semibold lg:text-[55px]',
          purple ? 'text-white' : 'text-brand-blue'
        )}
      >
        {value}
      </p>
    </div>
  );
}

const QUICK_ACTIONS = [
  {
    title: 'Create Event',
    subtitle: 'Click here to create Events',
    href: '/ministry-admin/events/create',
    icon: (
      <span className="flex size-9 items-center justify-center rounded-full bg-[#22a45d]">
        <Plus className="size-5 text-white" />
      </span>
    ),
  },
  {
    title: 'Check-in',
    subtitle: 'Click here to check in',
    href: '/ministry-admin/check-in',
    icon: <CheckSquare className="size-8 text-brand-blue" />,
  },
  {
    title: 'Attendance',
    subtitle: 'Click here to view attendance',
    href: '/ministry-admin/attendance',
    icon: <NotebookText className="size-8 text-brand-blue" />,
  },
];

export function QuickAccessCard() {
  return (
    <div className="rounded-[15px] bg-white p-6">
      <SectionHeading>Quick Access</SectionHeading>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {QUICK_ACTIONS.map((a) => (
          <Link
            key={a.title}
            href={a.href}
            className="flex flex-col gap-3 rounded-[9px] border border-[#eaeaea] p-4 no-underline transition-colors hover:bg-[#f8fbff]"
          >
            {a.icon}
            <div>
              <p className="font-poppins text-[16px] font-medium text-brand-blue">
                {a.title}
              </p>
              <p className="mt-1 font-poppins text-[12px] text-[#333]">
                {a.subtitle}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

const STATUSES: Record<string, { label: string; color: string }> = {
  DRAFT: { label: 'Draft', color: 'text-[#3e3e3e]' },
  PUBLISHED: { label: 'Published', color: 'text-brand-blue' },
  IN_PROGRESS: { label: 'In progress', color: 'text-[#ff8d28]' },
  COMPLETED: { label: 'Completed', color: 'text-[#34a853]' },
  CANCELED: { label: 'Canceled', color: 'text-[#eb0000]' },
  ARCHIVED: { label: 'Archived', color: 'text-[#3e3e3e]' },
};

/** `eventDate` and `eventTime` are in the viewer's time zone. */
function eventStart(event: TenantEvent): Date | null {
  const start = new Date(`${event.eventDate}T${event.eventTime || '00:00'}`);
  return Number.isNaN(start.getTime()) ? null : start;
}

function eventDateLabel(event: TenantEvent): string {
  const start = eventStart(event);
  if (!start) return '—';
  const day = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return event.eventTime ? `${day} • ${event.eventTime}` : day;
}

function countUpcoming(events: TenantEvent[]): number {
  const now = Date.now();
  return events.filter(
    (e) => !['CANCELED', 'ARCHIVED'].includes(e.status.toUpperCase()) && (eventStart(e)?.getTime() ?? 0) > now
  ).length;
}

/** Event counts for the stat cards, with a dash while the list has not loaded. */
export function eventTotals(events: TenantEvent[] | undefined): { total: string; upcoming: string } {
  if (!events) return { total: '—', upcoming: '—' };
  return { total: String(events.length), upcoming: String(countUpcoming(events)) };
}

export function EventsTable({
  title,
  events,
  limit,
}: {
  title: string;
  events: Load<TenantEvent[]>;
  limit?: number;
}) {
  if (events.failed) return <LoadError message="Events could not be loaded." onRetry={events.reload} />;
  if (!events.data) return <LoadingCard label="Loading events…" />;

  const rows: SmartRow[] = events.data.slice(0, limit).map((e) => {
    const date = eventDateLabel(e);
    const location = e.location || '—';
    const status = STATUSES[e.status.toUpperCase()] ?? { label: e.status || '—', color: 'text-[#3e3e3e]' };
    return {
      text: [e.name, date, location, status.label],
      cells: [
        <span key="n" className="font-poppins text-[12px] font-light">{e.name}</span>,
        <span key="d" className="font-poppins text-[12px] font-light">{date}</span>,
        <span key="l" className="font-poppins text-[12px] font-light">{location}</span>,
        <span key="s" className={cn('font-poppins text-[12px] font-light', status.color)}>
          {status.label}
        </span>,
      ],
    };
  });

  return (
    <SmartTable
      title={title}
      headers={['Event Name', 'Date & Time', 'Location', 'Status']}
      rows={rows}
      headerRowClassName="bg-[#f3f6ff]"
    />
  );
}
