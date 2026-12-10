'use client';

import { LoadingCard } from '@/components/ministry-admin/loading-card';
import { LoadError } from '@/components/shared/load-error';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import type { TenantMember } from '@/lib/api/tenant';
import type { Load } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';
import Link from 'next/link';

/* ---------------- Quick access ---------------- */

export function QuickAccessCard({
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
      className="flex flex-col gap-3 rounded-[14px] bg-white p-5 no-underline transition-colors hover:bg-[#f4f7ff]"
    >
      {icon}
      <div>
        <p className="text-[15px] font-semibold text-brand-blue">{title}</p>
        <p className="text-[12px] text-brand-gray-500">{subtitle}</p>
      </div>
    </Link>
  );
}

/* ---------------- Groups ---------------- */

export function GroupsUnavailable() {
  return (
    <UnavailableNotice title="Groups are not available yet">
      Groups cannot be viewed, created or edited at the moment.
    </UnavailableNotice>
  );
}

/* ---------------- Member list ---------------- */

export function MemberList({ members, limit }: { members: Load<TenantMember[]>; limit?: number }) {
  if (members.failed) return <LoadError message="Members could not be loaded." onRetry={members.reload} />;
  if (!members.data) return <LoadingCard label="Loading members…" />;

  const rows: SmartRow[] = members.data.slice(0, limit).map((m) => {
    const cells = [m.name, m.phone || '—', m.email, m.joinedAt || '—'];
    return {
      text: [...cells, m.status],
      cells: [
        <span key="name" className="font-medium">{m.name}</span>,
        ...cells.slice(1),
        <span
          key="status"
          className={cn('font-medium', m.status === 'Active' ? 'text-[#34a853]' : 'text-[#eb0000]')}
        >
          {m.status}
        </span>,
      ],
    };
  });

  return <SmartTable title="Member List" headers={['Name', 'Phone', 'Email', 'Join Date', 'Status']} rows={rows} />;
}
