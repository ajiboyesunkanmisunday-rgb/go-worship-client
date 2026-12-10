'use client';

import { useState, useEffect, useMemo } from 'react';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { Info, KeyRound, Loader2, Search, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  getSystemPermissions,
  getSystemPermissionById,
  activeLabel,
  type SystemPermission,
} from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { cn } from '@/lib/utils';

type PermRow = {
  id: string;
  name: string;
  code: string;
  scope: string;
  authority: string;
  status: string;
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#f4f4f4] py-2.5 last:border-0">
      <span className="shrink-0 text-[12px] text-brand-gray-500">{label}</span>
      <span className="break-all text-right text-[13px] font-medium text-[#333]">{value || '—'}</span>
    </div>
  );
}

function PermissionDetailModal({
  permId,
  preloadedPerm,
  open,
  onClose,
}: {
  permId: string | null;
  preloadedPerm?: SystemPermission | null;
  open: boolean;
  onClose: () => void;
}) {
  const [fetched, setFetched] = useState<{ id: string; perm: SystemPermission | null } | null>(null);

  useEffect(() => {
    if (!permId || !open || preloadedPerm) return;
    let live = true;
    getSystemPermissionById(permId)
      .then((perm) => {
        if (live) setFetched({ id: permId, perm });
      })
      .catch(() => {
        if (live) setFetched({ id: permId, perm: null });
      });
    return () => {
      live = false;
    };
  }, [permId, preloadedPerm, open]);

  const result = fetched && fetched.id === permId ? fetched : null;
  const perm = preloadedPerm ?? result?.perm ?? null;
  const fetchError = !preloadedPerm && result !== null && result.perm === null;

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[92%] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
          <div className="flex items-start justify-between">
            <Dialog.Title className="text-[18px] font-bold">Permission details</Dialog.Title>
            <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {fetchError ? (
            <p className="py-8 text-center text-[13px] text-brand-gray-500">
              Could not load permission details.
            </p>
          ) : !perm ? (
            <p className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
          ) : (
            <div className="mt-5 flex flex-col gap-0">
              <InfoRow label="Name" value={String(perm.name ?? '')} />
              <InfoRow label="Code" value={String(perm.code ?? '')} />
              <InfoRow label="Scope" value={String(perm.authorityScope ?? '')} />
              <InfoRow label="Authority" value={String(perm.authority ?? perm.code ?? '')} />
              <InfoRow label="Resource" value={String(perm.resource ?? '')} />
              <InfoRow label="HTTP method" value={String(perm.httpMethod ?? '')} />
              <InfoRow label="Endpoint pattern" value={String(perm.endpointPattern ?? '')} />
              <InfoRow label="Description" value={String(perm.description ?? '')} />
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function SystemPermissionsPage() {
  const { data, loading, failed, reload } = useLoad(getSystemPermissions);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const permissions: PermRow[] = useMemo(
    () =>
      (data ?? [])
        .map((p) => ({
          id: String(p.id ?? p.code ?? ''),
          name: String(p.name ?? p.code ?? ''),
          code: String(p.code ?? ''),
          scope: String(p.authorityScope ?? ''),
          authority: String(p.authority ?? p.code ?? ''),
          status: activeLabel(p.active),
        }))
        .filter((p) => p.name),
    [data],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return permissions;
    return permissions.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.authority.toLowerCase().includes(q) ||
        p.scope.toLowerCase().includes(q),
    );
  }, [search, permissions]);

  const openDetail = (id: string) => {
    setSelectedId(id);
    setModalOpen(true);
  };

  const rows: SmartRow[] = filtered.map((p) => ({
    group: p.scope || 'Other',
    text: [p.name, p.code, p.scope, p.authority, p.status],
    cells: [
      <span key="n" className="font-medium text-[#333]">{p.name}</span>,
      <span key="c" className="font-mono text-[11px] text-brand-gray-500">{p.code || '—'}</span>,
      <span key="sc" className="rounded-full bg-[#f2f2f2] px-2 py-0.5 text-[11px] text-[#555]">{p.scope || '—'}</span>,
      <span key="a" className="font-mono text-[11px] text-brand-gray-500">{p.authority || '—'}</span>,
      <span
        key="s"
        className={cn(
          'rounded-full px-2.5 py-1 text-[11px] font-medium',
          p.status === 'Active' ? 'bg-[#e7f7ee] text-[#34a853]' : 'bg-[#f2f2f2] text-[#555]'
        )}
      >
        {p.status}
      </span>,
      <button
        key="d"
        type="button"
        onClick={() => openDetail(p.id)}
        className="rounded-[6px] border border-[#ddd] px-3 py-1 text-[11px] font-medium text-[#333] transition-colors hover:border-brand-blue hover:bg-[#f4f7ff] hover:text-brand-blue"
      >
        View
      </button>,
    ],
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <KeyRound className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">System permissions</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Manage authorized access within each account scope.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-[10px] border border-[#dde4f0] bg-[#f4f7ff] px-4 py-3">
        <Info className="mt-0.5 size-4 shrink-0 text-brand-blue" />
        <p className="text-[13px] text-[#444]">
          Permissions authorize specific actions. Open a permission to inspect its resource, HTTP method and endpoint pattern.
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, code, authority or scope"
          className="h-[42px] w-full rounded-[10px] border border-[#ddd] bg-white pl-9 pr-4 text-[13px] outline-none focus:border-brand-blue"
        />
      </div>

      {loading ? (
        <div className="rounded-[14px] bg-white p-10 text-center">
          <Loader2 className="mx-auto size-6 animate-spin text-brand-blue" />
        </div>
      ) : failed ? (
        <LoadError message="Permissions could not be loaded." onRetry={reload} />
      ) : (
        <SmartTable
          headers={['NAME', 'CODE', 'SCOPE', 'AUTHORITY', 'STATUS', 'DETAILS']}
          rows={rows}
          filterAll="All permissions"
        />
      )}

      <PermissionDetailModal
        permId={selectedId}
        preloadedPerm={data?.find((p) => String(p.id ?? p.code ?? '') === selectedId) ?? null}
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelectedId(null); }}
      />
    </div>
  );
}
