'use client';

import { usePaginationParams } from '@/hooks/use-pagination-params';
import { useEffect, useState } from 'react';
import { getCustomerPayments, getDonationFundNames, type PaymentResponse } from '@/lib/api/customer';
import { GivingsTable } from './givings-table';

type Loaded =
  | { key: string; failed: false; payments: PaymentResponse[]; totalItems: number; pageCount: number }
  | { key: string; failed: true };

/** The member's payment history, one server page at a time. */
export function GivingHistory({ title }: { title: string }) {
  const { pagination, setPagination } = usePaginationParams();
  const { pageIndex, pageSize } = pagination;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [fundNames, setFundNames] = useState<Map<string, string>>(new Map());
  const [attempt, setAttempt] = useState(0);
  const key = `${pageIndex}|${pageSize}|${attempt}`;

  useEffect(() => {
    let live = true;
    getCustomerPayments(pageIndex, pageSize)
      .then((page) => {
        if (!live) return;
        setLoaded({
          key,
          failed: false,
          payments: page.content,
          totalItems: page.totalElements ?? page.content.length,
          pageCount: page.totalPages,
        });
      })
      .catch(() => {
        if (live) setLoaded({ key, failed: true });
      });
    return () => {
      live = false;
    };
  }, [pageIndex, pageSize, key]);

  useEffect(() => {
    // Fund names only label the rows; without them the column shows a dash.
    getDonationFundNames().then(setFundNames).catch(() => {});
  }, []);

  const current = loaded?.key === key ? loaded : null;
  const page = current && !current.failed ? current : null;

  return (
    <GivingsTable
      title={title}
      isLoading={!current}
      isError={current?.failed}
      refetch={() => setAttempt((n) => n + 1)}
      totalItems={page?.totalItems ?? 0}
      pageCount={page?.pageCount ?? 0}
      data={(page?.payments ?? []).map((payment) => ({
        ...payment,
        fund: fundNames.get(payment.businessReferenceId ?? ''),
      }))}
      pagination={pagination}
      setPagination={setPagination}
    />
  );
}
