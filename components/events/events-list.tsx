'use client';

import { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { usePaginationParams } from '@/hooks/use-pagination-params';
import { DataTable } from '../ui/data-table';
import { EventsLoadError } from './events-load-error';
import { formatEventTime, useMemberEvents, type MemberEvent } from './use-member-events';

const columns: ColumnDef<MemberEvent>[] = [
  {
    header: 'Event Name',
    accessorKey: 'title',
  },
  {
    header: 'Date & Time',
    cell: (info) => info.getValue(),
    accessorFn: (event) => formatEventTime(event.startAt) || '—',
  },
  {
    header: 'Location',
    accessorFn: (event) => event.location || '—',
    cell: (info) => info.getValue(),
  },
  {
    header: 'Type',
    accessorFn: (event) => event.eventType?.replaceAll('_', ' ').toLowerCase() || '—',
    cell: (info) => <span className="capitalize">{String(info.getValue())}</span>,
  },
  {
    header: 'Registration',
    accessorFn: (event) =>
      event.registered ? 'Registered' : event.registrationRequired ? 'Open' : 'Not needed',
    cell: (info) => info.getValue(),
  },
  {
    header: 'Action',
    cell: ({ row: { original: event } }) =>
      event.registrationRequired && !event.registered ? (
        <Link
          href={`/dashboard/events/${event.id}/register`}
          className="font-medium text-[#22A45D] no-underline hover:underline"
        >
          Register
        </Link>
      ) : (
        <Link
          href={`/dashboard/events/${event.id}`}
          className="font-medium text-brand-blue no-underline hover:underline"
        >
          View
        </Link>
      ),
  },
];

export function EventsList() {
  const { pagination, setPagination } = usePaginationParams();
  const { state, reload } = useMemberEvents();

  if (state.status === 'failed') {
    return <EventsLoadError unavailable={state.unavailable} onRetry={reload} />;
  }

  const events = state.status === 'ready' ? state.upcoming : [];
  const start = pagination.pageIndex * pagination.pageSize;

  return (
    <DataTable<MemberEvent, keyof MemberEvent>
      title="Upcoming events"
      columns={columns}
      data={events.slice(start, start + pagination.pageSize)}
      noDataMessage="No upcoming events."
      pageCount={Math.ceil(events.length / pagination.pageSize)}
      pagination={pagination}
      setPagination={setPagination}
      totalItems={events.length}
      isLoading={state.status === 'loading'}
    />
  );
}
