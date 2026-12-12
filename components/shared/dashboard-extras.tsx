'use client';

import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import type { DashboardAlert, DashboardSection } from '@/lib/api/dashboard';
import { dashboardLink, type DashboardPortal } from '@/lib/dashboard-links';
import { cn } from '@/lib/utils';

const URGENT = /CRITICAL|HIGH|ERROR|DANGER/i;

/** The problems the API says need attention. */
export function DashboardAlerts({ alerts, portal }: { alerts: DashboardAlert[]; portal: DashboardPortal }) {
  if (alerts.length === 0) return null;
  return (
    <ul aria-label="Alerts" className="flex flex-col gap-2">
      {alerts.map((alert) => {
        const link = dashboardLink(portal, alert.actionType, alert.actionRoute);
        const urgent = URGENT.test(alert.severity ?? '');
        return (
          <li
            key={alert.code}
            className={cn(
              'flex flex-wrap items-center gap-3 rounded-[12px] border px-4 py-3',
              urgent ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'
            )}
          >
            <TriangleAlert aria-hidden="true" className={cn('size-4 shrink-0', urgent ? 'text-red-600' : 'text-amber-600')} />
            <div className="min-w-0 flex-1 text-[13px]">
              <p className="font-semibold">{alert.title}</p>
              <p className="text-brand-gray-500">{alert.message}</p>
            </div>
            {link && (
              <Link href={link} className="text-[13px] font-medium text-brand-blue">
                Review
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Labelled horizontal bars, scaled to the largest figure. */
export function BarList({
  items,
  format = (value) => value.toLocaleString(),
}: {
  items: { key: string; label: string; value: number }[];
  format?: (value: number) => string;
}) {
  const largest = Math.max(...items.map((item) => Math.abs(item.value)), 1);
  return (
    <ul className="mt-3 flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item.key} className="text-[13px]">
          <div className="flex justify-between gap-3">
            <span className="min-w-0 break-words">{item.label}</span>
            <span className="font-medium">{format(item.value)}</span>
          </div>
          <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-[#eef1f8]">
            <div className="h-full rounded-full bg-brand-blue" style={{ width: `${(Math.abs(item.value) / largest) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A section's breakdowns, tables and shortcuts, below its figures and charts. */
export function SectionExtras({ section, portal }: { section: DashboardSection; portal: DashboardPortal }) {
  const actions = section.actions
    .map((action) => ({ ...action, link: dashboardLink(portal, action.type, action.route) }))
    .filter((action) => action.link);

  return (
    <>
      {section.breakdowns.map((breakdown) => (
        <div key={breakdown.code} className="rounded-[14px] bg-white p-6">
          <p className="text-[14px] font-semibold">{breakdown.label}</p>
          <BarList items={breakdown.items} />
        </div>
      ))}

      {section.tables.map((table) => (
        <div key={table.code} className="rounded-[14px] bg-white p-6">
          <p className="text-[14px] font-semibold">{table.title}</p>
          {table.rows.length === 0 ? (
            <p className="mt-3 text-[13px] text-brand-gray-500">Nothing to show for this period.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#eee] text-[12px] text-brand-gray-500">
                    {table.columns.map((column) => (
                      <th key={column.key} scope="col" className="py-2 pr-3 font-medium">{column.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.id} className="border-b border-[#f3f3f3]">
                      {table.columns.map((column) => (
                        <td key={column.key} className="py-2.5 pr-3">{String(row.values[column.key] ?? '—')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {table.moreAvailable && (
            <p className="mt-2 text-[12px] text-brand-gray-500">
              Showing {table.rows.length} of {table.totalRows} records.
            </p>
          )}
        </div>
      ))}

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((action) =>
            action.enabled === false ? (
              <span
                key={action.type}
                title={action.disabledReason}
                className="rounded-[8px] border border-[#eee] px-3 py-1.5 text-[13px] text-brand-gray-400"
              >
                {action.label}
              </span>
            ) : (
              <Link
                key={action.type}
                href={action.link!}
                className="rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium hover:border-brand-blue hover:text-brand-blue"
              >
                {action.label}
              </Link>
            )
          )}
        </div>
      )}
    </>
  );
}
