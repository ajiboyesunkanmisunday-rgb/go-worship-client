'use client';

import { StatCard } from '@/components/ministry/shared';
import { getUnifiedDashboard } from '@/lib/api/dashboard';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';

const loadDashboard = () => getUnifiedDashboard('LAST_30_DAYS', 'USD', undefined, 'system');

/** System → Transactions (board 778:38441). */
export default function SystemTransactionsPage() {
  const dashboard = useLoad(loadDashboard);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Transactions</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Manage all church transactions on the platform
        </p>
      </div>

      {dashboard.failed && (
        <LoadError message="Total giving could not be loaded." onRetry={dashboard.reload} />
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          title="Total Giving"
          value={dashboard.data?.totalGiving ?? '—'}
          subtitle="Last 30 days"
          variant="blue"
        />
      </div>

      <UnavailableNotice title="Transaction history is not available">
        The platform does not provide a list of transactions across churches, so individual gifts and
        receipts cannot be shown here.
      </UnavailableNotice>
    </div>
  );
}
