'use client';

import { DataTable } from '../ui/data-table';
import { Button } from '../ui/button';
import Link from 'next/link';
import { ColumnDef, OnChangeFn, PaginationState } from '@tanstack/react-table';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { PaymentResponse } from '@/lib/api/customer';
import { formatGift, giftDate, giftStatus, giftType, paymentMethodName } from './giving-format';

export type GivingRow = PaymentResponse & { fund?: string };

const columns: ColumnDef<GivingRow>[] = [
  {
    header: 'Date',
    cell: (info) => info.getValue(),
    accessorFn: (row) => {
      const date = giftDate(row);
      return date ? format(date, 'MMM d, yyyy') : '—';
    },
  },
  {
    header: 'Amount',
    cell: (info) => info.getValue(),
    accessorFn: (row) => formatGift(row.amount, row.currency),
  },
  {
    header: 'Fund/Campaign',
    cell: (info) => info.getValue(),
    accessorFn: (row) => row.fund ?? '—',
  },
  {
    header: 'Payment Method',
    cell: (info) => info.getValue(),
    accessorFn: (row) => paymentMethodName(row.gatewayType),
  },
  {
    header: 'Type',
    cell: (info) => info.getValue(),
    accessorFn: (row) => giftType(row.source),
  },
  {
    header: 'Status',
    accessorFn: (row) => giftStatus(row.status),
    cell: (info) => {
      const label = String(info.getValue());
      return (
        <span
          className={cn('font-medium', {
            'text-[#34A853]': label === 'Successful',
            'text-[#EB0000]': label === 'Failed',
            'text-[#FF8D28]': label === 'Pending',
          })}
        >
          {label}
        </span>
      );
    },
  },
  {
    header: 'Receipt',
    cell: ({ row }) => (
      <Button
        className={cn(
          'roudned-full min-h-[34px] max-h-[34px] font-normal',
          'rounded-full text-[14px] leading-0'
        )}
        asChild
      >
        <Link scroll={false} href={`/dashboard/givings/receipt/${row.original.id}`}>
          View
        </Link>
      </Button>
    ),
  },
];

type Props = {
  title: string;
  isLoading?: boolean;
  isError?: boolean;
  refetch?: () => void;
  totalItems: number;
  pageCount: number;
  data: GivingRow[];
  pagination: PaginationState;
  setPagination: OnChangeFn<PaginationState>;
};

export function GivingsTable({ title, data, ...table }: Props) {
  return (
    <DataTable<GivingRow, keyof GivingRow>
      title={title}
      columns={columns}
      data={data}
      noDataMessage="You don't have any recent activity yet"
      {...table}
    />
  );
}
