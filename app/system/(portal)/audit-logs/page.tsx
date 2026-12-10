'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Download, MoreHorizontal, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import {
  getSystemAuditEventsRecent,
  getSystemAuditSensitiveActions,
  getSystemAuditRolePermissionChanges,
  getSystemAuditPaymentGatewayChanges,
  getSystemAuditEventById,
  systemAuditExportUrl,
  type SystemAuditEvent,
} from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { toast } from 'sonner';
import { LoadError } from '@/components/shared/load-error';

/**
 * System → Audit Logs (778:38441). Matches the design: heading + "Track all
 * platform activities and changes", a table with Action / Resource / User /
 * Details / IP Address / Timestamp, coloured Action badges, and a per-row
 * "Log Details" modal. (Was previously pattern-built with the wrong columns —
 * Actor/Action/Target/Severity — and a "Recent Events" title.)
 */

type Log = {
  id?: string;
  action: string;
  resource: string;
  user: string;
  details: string;
  ip: string;
  time: string;
};

type AuditTab = 'All activity' | 'Sensitive actions' | 'Roles & permissions' | 'Payment gateways';

const AUDIT_TABS: AuditTab[] = [
  'All activity',
  'Sensitive actions',
  'Roles & permissions',
  'Payment gateways',
];

const FETCHERS: Record<AuditTab, () => Promise<SystemAuditEvent[]>> = {
  'All activity':        getSystemAuditEventsRecent,
  'Sensitive actions':   getSystemAuditSensitiveActions,
  'Roles & permissions': getSystemAuditRolePermissionChanges,
  'Payment gateways':    getSystemAuditPaymentGatewayChanges,
};

const ACTION_BADGE: Record<string, string> = {
  Created: 'bg-[#eafaf0] text-[#22a45d]',
  Updated: 'bg-[#fff4e5] text-[#ff8d28]',
  Suspended: 'bg-[#fff4e5] text-[#ff8d28]',
  Deleted: 'bg-[#fde8e8] text-[#eb0000]',
};


function ActionBadge({ action }: { action: string }) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-1 text-[11px] font-medium',
        ACTION_BADGE[action] ?? 'bg-[#eef1f6] text-brand-gray-600'
      )}
    >
      {action}
    </span>
  );
}

function normalizeAction(raw: string): string {
  const u = raw.toUpperCase();
  if (u.includes('CREATE')) return 'Created';
  if (u.includes('UPDATE') || u.includes('MODIFY') || u.includes('EDIT')) return 'Updated';
  if (u.includes('SUSPEND') || u.includes('DISABLE') || u.includes('DEACTIVATE')) return 'Suspended';
  if (u.includes('DELETE') || u.includes('REMOVE')) return 'Deleted';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function fmtLogDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: 'numeric', minute: '2-digit', hour12: true,
    });
  } catch { return iso; }
}

function mapLogRow(e: SystemAuditEvent): Log {
  return {
    id:       e.id,
    action:   normalizeAction(e.action ?? ''),
    resource: e.resourceType ?? e.resourceId ?? '—',
    user:     e.username ?? e.userId ?? '—',
    details:  e.summary ?? '—',
    ip:       e.ipAddress ?? '—',
    time:     fmtLogDate(e.createdAt) || '—',
  };
}

/** Mounted once per tab, so one tab's events are never shown under another. */
function AuditTable({ tab, onOpen }: { tab: AuditTab; onOpen: (log: Log) => void }) {
  const events = useLoad(FETCHERS[tab]);

  if (events.failed) {
    return <LoadError message="Audit logs could not be loaded." onRetry={events.reload} />;
  }
  if (!events.data) {
    return <p className="py-10 text-center text-[14px] text-brand-gray-500">Loading…</p>;
  }

  const logs = events.data.map(mapLogRow);
  const rows: SmartRow[] = logs.map((l) => ({
    group: l.action,
    text: [l.action, l.resource, l.user, l.details, l.ip, l.time],
    cells: [
      <ActionBadge key="a" action={l.action} />,
      l.resource,
      <span key="u" className="font-medium">{l.user}</span>,
      <span key="d" className="text-brand-gray-500">{l.details}</span>,
      <span key="ip" className="text-brand-gray-500">{l.ip}</span>,
      <span key="t" className="text-brand-gray-500">{l.time}</span>,
      <button
        key="m"
        type="button"
        onClick={() => onOpen(l)}
        aria-label="Log details"
        className="flex size-7 items-center justify-center rounded-full hover:bg-[#eef1f6]"
      >
        <MoreHorizontal className="size-4" />
      </button>,
    ],
  }));

  return (
    <SmartTable
      headers={['Action', 'Resource', 'User', 'Details', 'IP Address', 'Timestamp', '']}
      rows={rows}
      filterOptions={[...new Set(logs.map((l) => l.action))].filter(Boolean)}
      filterAll="All actions"
    />
  );
}

export default function SystemAuditLogsPage() {
  const [selected, setSelected] = useState<Log | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<Record<string, unknown> | null>(null);
  const [activeTab, setActiveTab] = useState<AuditTab>('All activity');

  const openLog = (log: Log) => {
    setSelected(log);
    setSelectedDetail(null);
    if (log.id) {
      getSystemAuditEventById(log.id)
        .then((d) => setSelectedDetail(d as Record<string, unknown>))
        .catch(() => toast.error('The full record could not be loaded.'));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Audit Logs</h1>
          <p className="text-[14px] text-brand-gray-500">
            Track all platform activities and changes
          </p>
        </div>
        <a
          href={systemAuditExportUrl()}
          download="audit-logs.csv"
          className="flex h-[40px] items-center gap-2 rounded-[8px] border border-[#ddd] px-4 text-[13px] text-[#333] transition-colors hover:bg-[#f5f5f5] no-underline"
        >
          <Download className="size-4" />
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        {AUDIT_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setActiveTab(t)}
            className={cn(
              'rounded-full px-4 py-1.5 transition-colors',
              t === activeTab
                ? 'bg-brand-blue text-white'
                : 'bg-[#f2f2f2] text-brand-gray-500 hover:bg-[#e6e6e6]'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <AuditTable key={activeTab} tab={activeTab} onOpen={openLog} />

      <Dialog.Root
        open={!!selected}
        onOpenChange={(v) => { if (!v) { setSelected(null); setSelectedDetail(null); } }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex w-[92%] max-w-[440px] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 rounded-[16px] bg-white p-7 data-[state=open]:animate-in data-[state=open]:zoom-in-95">
            <div className="flex items-start justify-between">
              <div>
                <Dialog.Title className="text-[20px] font-bold">
                  Log Details
                </Dialog.Title>
                <p className="text-[12px] text-brand-gray-500">
                  Track all platform activities and changes
                </p>
              </div>
              <Dialog.Close aria-label="Close">
                <span className="flex size-8 items-center justify-center rounded-full border border-[#ddd]">
                  <X className="size-4" />
                </span>
              </Dialog.Close>
            </div>

            {selected && (
              <div className="grid grid-cols-2 gap-x-6 gap-y-5">
                <LogField label="Action">
                  <ActionBadge action={selected.action} />
                </LogField>
                <LogField label="Resources">{selected.resource}</LogField>
                <LogField label="User">{selected.user}</LogField>
                <LogField label="IP Address">{selected.ip}</LogField>
                <LogField label="Timestamp">{selected.time}</LogField>
                <LogField label="Details">{selected.details}</LogField>
              </div>
            )}
            {selectedDetail && (
              <div className="mt-4 rounded-[8px] bg-[#f6f8fc] p-3">
                <p className="mb-2 text-[11px] font-medium text-brand-gray-500 uppercase tracking-wide">Extended Details</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                  {Object.entries(selectedDetail)
                    .filter(([, v]) => v !== null && v !== undefined && typeof v !== 'object')
                    .slice(0, 10)
                    .map(([k, v]) => (
                      <div key={k}>
                        <span className="text-[10px] text-brand-gray-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}: </span>
                        <span className="font-medium text-[#333]">{String(v)}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function LogField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-[12px] text-brand-gray-500">{label}</p>
      <div className="mt-1 text-[14px] font-medium text-[#333]">{children}</div>
    </div>
  );
}
