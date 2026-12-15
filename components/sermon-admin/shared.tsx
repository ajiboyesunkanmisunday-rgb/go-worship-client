'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { cn } from '@/lib/utils';
import { FolderClosed, Plus } from 'lucide-react';
import Link from 'next/link';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import type { PublicationStatus } from './content';

/* ---------------- Quick Access ---------------- */

function QuickCard({
  icon,
  title,
  subtitle,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-[12px] border border-[#f0f0f0] bg-white p-4 no-underline transition-colors hover:bg-[#f4f7ff]"
    >
      {icon}
      <div>
        <p className="text-[14px] font-semibold text-brand-blue">{title}</p>
        <p className="text-[11px] text-brand-gray-500">{subtitle}</p>
      </div>
    </Link>
  );
}

export function QuickAccess() {
  return (
    <div className="rounded-[14px] bg-white p-5">
      <SectionHeading>Quick Access</SectionHeading>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <QuickCard
          href="/sermon-admin/media"
          title="Uploaded Media"
          subtitle="View media library"
          icon={
            <span className="flex size-9 items-center justify-center rounded-[8px] bg-[#ff8d28]">
              <FolderClosed className="size-5 text-white" />
            </span>
          }
        />
        <QuickCard
          href="/sermon-admin/sermons/create"
          title="Add new Sermon"
          subtitle="Click here to add sermons"
          icon={
            <span className="flex size-9 items-center justify-center rounded-[8px] bg-[#22a45d]">
              <Plus className="size-5 text-white" />
            </span>
          }
        />
        <QuickCard
          href="/sermon-admin/series/create"
          title="Create new series"
          subtitle="Click here to create series"
          icon={
            <span className="flex size-9 items-center justify-center rounded-[8px] bg-[#22a45d]">
              <Plus className="size-5 text-white" />
            </span>
          }
        />
      </div>
    </div>
  );
}

/* ---------------- Status text ---------------- */

const STATUS_COLOR: Record<PublicationStatus, string> = {
  Published: 'text-[#34a853]',
  Draft: 'text-[#eb0000]',
  Unknown: 'text-[#333]',
};

export function StatusText({ value }: { value: PublicationStatus }) {
  return <span className={cn('font-medium', STATUS_COLOR[value])}>{value}</span>;
}

/* ---------------- Data card (SmartTable wrapper) ---------------- */

export function DataCard({
  title,
  headers,
  rows,
  filterOptions,
  filterAll,
}: {
  title: string;
  headers: string[];
  rows: SmartRow[];
  filterOptions?: string[];
  filterAll?: string;
}) {
  return (
    <SmartTable
      title={title}
      headers={headers}
      rows={rows}
      filterOptions={filterOptions}
      filterAll={filterAll}
      exportLabel="Export CSV"
      headerRowClassName="bg-[#f7f9fc]"
    />
  );
}

/* ---------------- Row actions ---------------- */

/** "View" for a published record, "Edit" for a draft. */
export function ViewEditButton({ status, href }: { status: PublicationStatus; href: string }) {
  const view = status !== 'Draft';
  return (
    <Link
      href={view ? href : `${href}/edit`}
      className={cn(
        'flex h-8 w-[52px] items-center justify-center rounded-[6px] text-[11px] text-white no-underline',
        view ? 'bg-brand-blue' : 'bg-brand-gray-300'
      )}
    >
      {view ? 'View' : 'Edit'}
    </Link>
  );
}

export function PublishButton({
  status,
  disabled,
  onClick,
}: {
  status: PublicationStatus;
  disabled: boolean;
  onClick: () => void;
}) {
  if (status === 'Unknown') return null;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex h-8 min-w-[64px] items-center justify-center rounded-[6px] text-[11px] text-white disabled:opacity-50',
        status === 'Published' ? 'bg-brand-gray-400' : 'bg-green-600'
      )}
    >
      {status === 'Published' ? 'Unpublish' : 'Publish'}
    </button>
  );
}
