'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Folder, FolderPlus, MessageSquarePlus } from 'lucide-react';
import { TransactionsTable, toTransaction } from '@/components/ministry/shared';
import { formatDate, publicationStatus } from '@/components/sermon-admin/content';
import { DashboardAlerts } from '@/components/shared/dashboard-extras';
import {
  ActivityPanel,
  CardSkeletons,
  DashboardHeader,
  HeadlineCard,
  MoreFigures,
  TrendPanel,
  ViewSelect,
  metricValue,
  useDashboardView,
  type ActivityItem,
  type Tone,
} from '@/components/shared/dashboard-layout';
import { LoadError } from '@/components/shared/load-error';
import { RefreshButton } from '@/components/shared/refresh-button';
import { getProfile } from '@/lib/api/auth';
import { getUnifiedDashboard, givingSeries, givingTrend } from '@/lib/api/dashboard';
import { headlineMetrics, metricCaption } from '@/lib/api/dashboard-display';
import { getTenantBillingPayments, getTenantBranding, getTenantSermons } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

const SECTION_SUBTITLES: Record<string, string> = {
  OVERVIEW:            'Authorized tenant and campus operational summary.',
  USERS:               'Authorized tenant and campus operational summary.',
  CAMPUSES:            'Authorized tenant and campus operational summary.',
  SUBSCRIPTION:        'Authorized dashboard information.',
  MEMBERS:             'Authorized tenant and campus operational summary.',
  PLATFORM_OVERVIEW:   'Current platform tenant, user, campus and session health.',
  SECURITY:            'Authentication, session, MFA and audit health.',
  TENANT_GROWTH:       'Tenants created during the selected period.',
  COMPLIANCE:          'Authentication, session, MFA and audit health.',
  AUDIT:               'Authentication, session, MFA and audit health.',
  SUBSCRIPTIONS:       'Platform subscription and invoice health.',
  TENANTS:             'Authorized tenant and campus operational summary.',
  EVENTS:              'Events and attendance summary.',
  CONTENT:             'Published content summary.',
  GIVING:              'Giving and donation summary.',
  ENGAGEMENT_OVERVIEW: 'Member engagement summary.',
};

const HEADLINE = [
  'RECEIVED_DONATIONS',
  'TOTAL_GIVING',
  'DONATION_TOTAL',
  'ACTIVE_USERS',
  'UPCOMING_EVENTS',
  'PUBLISHED_SERMONS',
];
const TONES: Tone[] = ['brand', 'mint', 'teal', 'ice'];

const SHORTCUTS = [
  { href: '/ministry/media/uploads', title: 'Uploaded Media', subtitle: 'Open the media library', icon: Folder, color: 'text-[#ff8d28]' },
  { href: '/ministry/media/new', title: 'Add new Sermon', subtitle: 'Click here to add sermons', icon: FolderPlus, color: 'text-[#22a45d]' },
  { href: '/ministry/media/series/new', title: 'Create new series', subtitle: 'Click here to create a series', icon: FolderPlus, color: 'text-[#22a45d]' },
  { href: '/ministry/communication/new', title: 'New Message', subtitle: 'Click here to send messages', icon: MessageSquarePlus, color: 'text-[#22a45d]' },
];

const loadGiving = () =>
  getUnifiedDashboard('LAST_30_DAYS', 'USD', 'FINANCE').then((dashboard) => ({
    series: givingSeries(dashboard.rawSections),
    points: givingTrend(dashboard.rawSections).map((point) => ({ label: point.month, value: point.value })),
  }));

const loadActivity = () =>
  getTenantSermons().then((sermons) =>
    sermons.map((sermon, i): ActivityItem => {
      const status = publicationStatus(sermon);
      return {
        key: sermon.id ?? sermon.sermonId ?? String(i),
        title: sermon.title ?? 'Untitled sermon',
        detail: sermon.speakerName,
        at: Date.parse(sermon.sermonDate ?? '') || 0,
        when: formatDate(sermon.sermonDate),
        status: { label: status, className: status === 'Published' ? 'text-[#34a853]' : 'text-[#eb0000]' },
      };
    })
  );

const paidAt = (payment: { paidAt?: string; requestedAt?: string }) =>
  Date.parse(payment.paidAt ?? payment.requestedAt ?? '') || 0;

const loadTransactions = () =>
  getTenantBillingPayments(0, 50).then((page) =>
    [...(page?.content ?? [])].sort((a, b) => paidAt(b) - paidAt(a)).map(toTransaction)
  );

function formatDateRange() {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 30);
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: '2-digit' };
  return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', opts)}`;
}

export function MinistryDashboard() {
  const view = useDashboardView('TENANT_OPERATIONS', 'tenant');
  const [orgName, setOrgName] = useState('');
  const [lines, setLines] = useState(false);
  const profile = useLoad(getProfile);
  const giving = useLoad(loadGiving);
  const activity = useLoad(loadActivity);
  const transactions = useLoad(loadTransactions);
  const userName = [profile.data?.firstName, profile.data?.lastName].filter(Boolean).join(' ');

  useEffect(() => {
    getTenantBranding().then((b) => {
      if (b.organizationName) setOrgName(b.organizationName);
    }).catch(() => {});
  }, []);

  const refresh = () => {
    view.reload();
    giving.reload();
    activity.reload();
    transactions.reload();
  };

  const headline = headlineMetrics(view.sections, HEADLINE);

  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader
        title={<>Welcome back{userName ? `, ${userName}` : ''}! <span aria-hidden="true">👋</span></>}
        subtitle={`Welcome to the ${orgName || 'church'} dashboard${view.access ? ` · ${view.access}` : ''}`}
      >
        <ViewSelect families={view.families} value={view.family} onChange={view.choose} />
        <span className="hidden text-[13px] text-brand-gray-500 sm:inline">{formatDateRange()}</span>
        <button
          type="button"
          aria-pressed={lines}
          onClick={() => setLines((on) => !on)}
          className="h-9 rounded-[6px] border border-[#cdcdcd] bg-white px-3 text-[13px] hover:text-brand-blue"
        >
          Restyle charts
        </button>
        <RefreshButton
          onClick={refresh}
          busy={view.loading || giving.loading || activity.loading || transactions.loading}
        />
      </DashboardHeader>

      <DashboardAlerts alerts={view.alerts} portal="ministry" />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_168px]">
        {view.loading ? (
          <CardSkeletons className="grid grid-cols-2 gap-3 sm:gap-4" />
        ) : view.failed ? (
          <LoadError message="Dashboard data could not be loaded." onRetry={view.reload} />
        ) : headline.length > 0 ? (
          <div className="grid grid-cols-2 content-start gap-3 sm:gap-4">
            {headline.map(({ metric, section }, i) => {
              const { value, unavailable } = metricValue(metric);
              return (
                <HeadlineCard
                  key={metric.code}
                  label={metric.label}
                  value={value}
                  caption={unavailable ? undefined : metricCaption(metric, section.metrics)}
                  tone={TONES[i]}
                  valueClassName="text-brand-blue"
                />
              );
            })}
          </div>
        ) : (
          <p className="rounded-[14px] bg-white px-5 py-8 text-center text-[13px] text-brand-gray-500">
            No data available for this category.
          </p>
        )}

        <TrendPanel
          chart={{
            id: 'finance-overview',
            title: 'Finance overview',
            unit: giving.data?.series?.unit,
            currency: giving.data?.series?.currency,
            source: 'time',
            preferred: 'area',
            points: giving.data?.points ?? [],
          }}
          loading={giving.loading}
          failed={giving.failed}
          onRetry={giving.reload}
          lines={lines}
          empty="There is no giving to chart for the last 30 days."
        />

        <nav aria-label="Shortcuts" className="grid grid-cols-2 content-start gap-2 rounded-[10px] bg-[#f8fbff] p-2 sm:grid-cols-4 xl:grid-cols-1">
          {SHORTCUTS.map(({ href, title, subtitle, icon: Icon, color }) => (
            <Link key={href} href={href} className="flex flex-col gap-1 rounded-[6px] bg-white p-3 no-underline hover:opacity-80">
              <Icon aria-hidden="true" className={`size-6 ${color}`} />
              <span className="font-poppins text-[12px] font-medium text-brand-blue">{title}</span>
              <span className="font-poppins text-[10px] text-[#333]">{subtitle}</span>
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <ActivityPanel
          items={activity.data ?? []}
          loading={activity.loading}
          failed={activity.failed}
          onRetry={activity.reload}
          href="/ministry/media"
        />
        <div className="min-w-0">
          {transactions.failed ? (
            <LoadError message="Transactions could not be loaded." onRetry={transactions.reload} />
          ) : !transactions.data ? (
            <p role="status" className="text-[13px] text-brand-gray-500">Loading transactions…</p>
          ) : (
            <TransactionsTable rows={transactions.data} compact className="h-full bg-[#f8fbff]" />
          )}
        </div>
      </div>

      {!view.loading && !view.failed && (
        <MoreFigures
          sections={view.sections}
          headline={headline.map(({ metric }) => metric.code)}
          subtitles={SECTION_SUBTITLES}
          portal="ministry"
          lines={lines}
          omitSeries={giving.data?.series?.code}
        />
      )}
    </div>
  );
}
