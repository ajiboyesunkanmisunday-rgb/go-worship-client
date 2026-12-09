'use client';

import { useState, useEffect, useCallback } from 'react';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { cn } from '@/lib/utils';
import { Check, ChevronRight, ClipboardList, Loader2, ShieldCheck, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  getSystemRoles,
  getSystemPermissions,
  getSystemRole,
  getSystemRolePermissions,
  updateSystemRolePermissions,
  getSystemPermissionById,
  getSystemPermissionByCode,
  getSystemPermissionsByType,
  type SystemRole,
  type SystemPermission,
} from '@/lib/api/system';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';

type Role = {
  id: string;
  name: string;
  type: string;
  scope: string;
  permissionCount: number;
  status: string;
};

type Permission = {
  id: string;
  name: string;
  category: string;
  scope: string;
  description: string;
  status: string;
};

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-[#f2f2f2]">
        <ClipboardList className="size-7 text-[#bbb]" />
      </div>
      <p className="text-[14px] text-[#888]">No {label} found</p>
    </div>
  );
}

function PermDetailModal({
  permId,
  open,
  onClose,
}: {
  permId: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const [perm, setPerm] = useState<SystemPermission | null>(null);
  useEffect(() => {
    if (!permId || !open) return;
    getSystemPermissionById(permId).then(setPerm).catch(() => {});
  }, [permId, open]);

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[92%] max-w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
          <div className="flex items-start justify-between">
            <Dialog.Title className="text-[18px] font-bold">Permission Details</Dialog.Title>
            <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {perm ? (
            <div className="mt-5 flex flex-col gap-4">
              <InfoRow label="Name" value={String(perm.name ?? '')} />
              <InfoRow label="Code" value={String(perm.code ?? '')} />
              <InfoRow label="Type / Category" value={String(perm.type ?? '')} />
              <InfoRow label="Description" value={String(perm.description ?? '')} />
            </div>
          ) : (
            <div className="flex justify-center py-8"><Loader2 className="size-6 animate-spin text-brand-blue" /></div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function RoleDetailDrawer({
  roleId,
  preloadedRole,
  open,
  onClose,
}: {
  roleId: string | null;
  preloadedRole?: SystemRole | null;
  open: boolean;
  onClose: () => void;
}) {
  const [role, setRole] = useState<SystemRole | null>(null);
  const [allPerms, setAllPerms] = useState<SystemPermission[]>([]);
  const [assigned, setAssigned] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const load = useCallback(() => {
    if (!roleId) return;
    setLoading(true);
    setLoadError(false);
    // Use role data already in the list rather than calling GET /system/roles/{id},
    // which the backend does not serve reliably for individual role records.
    const rolePromise: Promise<SystemRole> = preloadedRole
      ? Promise.resolve(preloadedRole)
      : getSystemRole(roleId);
    Promise.all([rolePromise, getSystemPermissions()])
      .then(([r, perms]) => {
        setRole(r);
        setAllPerms(perms);
        // Load role-specific permissions separately — if this fails the drawer still works
        return getSystemRolePermissions(roleId)
          .then((rp) => {
            const ids = new Set<string>();
            if (Array.isArray(rp)) {
              (rp as (SystemPermission | string)[]).forEach((p) => {
                if (typeof p === 'string') { if (p) ids.add(p); }
                else { const pid = String(p.id ?? p.code ?? ''); if (pid) ids.add(pid); }
              });
            } else if (rp && typeof rp === 'object') {
              const r2 = rp as Record<string, unknown>;
              const pa = (r2.permissions ?? r2.permissionIds) as unknown[];
              if (Array.isArray(pa)) {
                pa.forEach((p) => {
                  if (typeof p === 'string') ids.add(p);
                  else if (p && typeof p === 'object') {
                    const pp = p as Record<string, unknown>;
                    const pid = String(pp.id ?? pp.code ?? '');
                    if (pid) ids.add(pid);
                  }
                });
              }
            }
            setAssigned(ids);
          })
          .catch(() => setAssigned(new Set()));
      })
      .catch(() => { setLoadError(true); })
      .finally(() => setLoading(false));
  }, [roleId, preloadedRole]);

  useEffect(() => {
    if (open) load();
    else { setRole(null); setEditing(false); setAssigned(new Set()); setLoadError(false); }
  }, [open, load]);

  const togglePerm = (permId: string) => {
    setAssigned((prev) => {
      const next = new Set(prev);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return next;
    });
  };

  const handleSave = async () => {
    if (!roleId) return;
    setSaving(true);
    try {
      const result = await updateSystemRolePermissions(roleId, { permissionIds: [...assigned] });
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Role permissions updated.');
      setEditing(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const grouped = allPerms.reduce<Record<string, SystemPermission[]>>((acc, p) => {
    const cat = String(p.type ?? 'Other');
    (acc[cat] ??= []).push(p);
    return acc;
  }, {});

  return (
    <>
      <Dialog.Root open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-0 right-0 z-50 flex h-full w-full max-w-[520px] flex-col bg-white shadow-2xl data-[state=open]:animate-in data-[state=open]:slide-in-from-right-5">
            <div className="flex items-start justify-between border-b border-[#eee] px-6 py-5">
              <div>
                <Dialog.Title className="text-[20px] font-bold">
                  {loading ? 'Loading…' : (role?.name ?? 'Role')}
                </Dialog.Title>
                <p className="mt-0.5 text-[12px] text-brand-gray-500">
                  {role?.description || 'Platform role'}
                </p>
              </div>
              <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd] hover:bg-[#f5f5f5]">
                <X className="size-4" />
              </Dialog.Close>
            </div>

            {loading ? (
              <div className="flex flex-1 items-center justify-center">
                <Loader2 className="size-7 animate-spin text-brand-blue" />
              </div>
            ) : loadError ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-[#fde8e8]">
                  <X className="size-5 text-[#eb0000]" />
                </div>
                <p className="text-[15px] font-semibold text-[#333]">Role details unavailable</p>
                <p className="text-[13px] text-brand-gray-500">
                  Could not load role permissions. Check your connection and try again.
                </p>
                <button
                  type="button"
                  onClick={load}
                  className="mt-1 rounded-[8px] border border-[#ddd] px-4 py-2 text-[13px] text-[#555] hover:bg-[#f5f5f5]"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="flex flex-1 flex-col gap-0 overflow-y-auto px-6 py-5">
                <div className="mb-4 flex flex-col gap-2">
                  <InfoRow label="Code" value={String(role?.code ?? '')} />
                  <InfoRow label="Scope" value={String(role?.authorityScope ?? role?.type ?? '')} />
                  <InfoRow label="Authority" value={String(role?.authority ?? '')} />
                  <InfoRow label="Role type" value={String(role?.roleType ?? '')} />
                  <InfoRow label="Status" value={role?.active === false ? 'Inactive' : 'Active'} />
                </div>

                <p className="mt-4 text-[13px] font-semibold text-[#333]">
                  Permissions
                  {editing && <span className="ml-2 text-[11px] font-normal text-brand-gray-500">(check to assign)</span>}
                </p>

                {Object.entries(grouped).map(([cat, perms]) => (
                  <div key={cat} className="mt-3">
                    <p className="mb-1.5 rounded bg-[#f4f7ff] px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand-blue">
                      {cat}
                    </p>
                    <div className="flex flex-col gap-1">
                      {perms.map((p) => {
                        const pid = String(p.id ?? p.code ?? '');
                        const checked = assigned.has(pid);
                        return (
                          <label
                            key={pid}
                            className={cn(
                              'flex cursor-pointer items-start gap-3 rounded-[8px] px-3 py-2.5 transition-colors',
                              editing ? 'hover:bg-[#f4f7ff]' : 'cursor-default',
                              checked && !editing ? 'bg-[#f4f7ff]' : ''
                            )}
                          >
                            <span
                              className={cn(
                                'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border',
                                checked
                                  ? 'border-brand-blue bg-brand-blue'
                                  : 'border-[#ccc] bg-white'
                              )}
                              onClick={() => editing && togglePerm(pid)}
                            >
                              {checked && <Check className="size-2.5 text-white" />}
                            </span>
                            <span className="flex flex-col">
                              <span className="text-[13px] font-medium text-[#333]">{p.name ?? p.code}</span>
                              {p.description && (
                                <span className="text-[11px] text-brand-gray-500">{p.description}</span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#eee] px-6 py-4">
              {editing ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="text-[13px] text-brand-gray-500 hover:opacity-70"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave()}
                    className="flex h-[38px] items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50"
                  >
                    {saving && <Loader2 className="size-4 animate-spin" />}
                    {saving ? 'Saving…' : 'Save permission assignments'}
                  </button>
                </>
              ) : (
                <>
                  <span />
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="flex h-[38px] items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white"
                  >
                    Edit permissions <ChevronRight className="size-4" />
                  </button>
                </>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => { setChallenge(null); setEditing(false); load(); }}
          onClose={() => setChallenge(null)}
        />
      )}
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#f4f4f4] py-2.5 last:border-0">
      <span className="text-[12px] text-brand-gray-500">{label}</span>
      <span className="text-right text-[13px] font-medium text-[#333]">{value || '—'}</span>
    </div>
  );
}

export default function SystemRolesPage() {
  const [activeTab, setActiveTab] = useState<'Roles' | 'Permissions'>('Roles');
  const [roles, setRoles] = useState<Role[]>([]);
  const [rawRoles, setRawRoles] = useState<SystemRole[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [selectedPermId, setSelectedPermId] = useState<string | null>(null);
  const [roleDrawerOpen, setRoleDrawerOpen] = useState(false);
  const [permModalOpen, setPermModalOpen] = useState(false);
  const [permTypeFilter, setPermTypeFilter] = useState('');
  const [permCodeSearch, setPermCodeSearch] = useState('');
  const [permCodeResult, setPermCodeResult] = useState<SystemPermission | null>(null);

  const loadAll = useCallback(() => {
    getSystemRoles()
      .then((arr) => {
        setRawRoles(arr);
        setRoles(arr.map((r) => ({
          id: String(r.id ?? r.code ?? ''),
          name: String(r.name ?? r.code ?? ''),
          type: String(r.type ?? 'System'),
          scope: 'Platform',
          permissionCount: 0,
          status: r.active === false ? 'Inactive' : 'Active',
        })).filter((r) => r.name));
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    getSystemPermissions()
      .then((arr) => {
        setPermissions(arr.map((p) => ({
          id: String(p.id ?? p.code ?? ''),
          name: String(p.name ?? p.code ?? ''),
          category: String(p.type ?? ''),
          scope: 'System',
          description: String(p.description ?? ''),
          status: 'Active',
        })).filter((p) => p.name));
      })
      .catch(() => {});
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const openRoleDrawer = (id: string) => {
    setSelectedRoleId(id);
    setRoleDrawerOpen(true);
  };

  const openPermModal = (id: string) => {
    setSelectedPermId(id);
    setPermModalOpen(true);
  };

  const handleFilterByType = async (type: string) => {
    if (!type) { loadAll(); return; }
    try {
      const arr = await getSystemPermissionsByType(type);
      const mapped: Permission[] = (arr as SystemPermission[]).map((p) => ({
        id: String(p.id ?? p.code ?? ''),
        name: String(p.name ?? p.code ?? ''),
        category: String(p.type ?? type),
        scope: 'System',
        description: String(p.description ?? ''),
        status: 'Active',
      })).filter((p) => p.name);
      setPermissions(mapped);
    } catch { toast.error('Could not filter permissions.'); }
  };

  const handleSearchByCode = async () => {
    if (!permCodeSearch.trim()) return;
    try {
      const p = await getSystemPermissionByCode(permCodeSearch.trim());
      setPermCodeResult(p);
    } catch { toast.error('Permission not found.'); }
  };

  const roleRows: SmartRow[] = roles.map((r) => ({
    group: r.status,
    text: [r.name, r.type, r.scope, String(r.permissionCount), r.status],
    cells: [
      <span key="n" className="flex items-center gap-2 font-medium">
        <span className="flex size-7 items-center justify-center rounded-[6px] bg-[#e9f0ff]">
          <ShieldCheck className="size-3.5 text-brand-blue" />
        </span>
        {r.name}
      </span>,
      <span key="t" className="text-brand-gray-500">{r.type}</span>,
      <span key="sc" className="rounded-full bg-[#f2f2f2] px-2 py-0.5 text-[11px] text-[#555]">{r.scope}</span>,
      <span key="p">{r.permissionCount}</span>,
      <span
        key="s"
        className={cn(
          'rounded-full px-2.5 py-1 text-[11px] font-medium',
          r.status === 'Active' ? 'bg-[#e7f7ee] text-[#34a853]' : 'bg-[#fde8e8] text-[#eb0000]'
        )}
      >
        {r.status}
      </span>,
      <span key="a" className="flex items-center gap-3 text-[12px] font-medium">
        <button
          type="button"
          onClick={() => openRoleDrawer(r.id)}
          className="text-brand-blue hover:opacity-70"
        >
          View / Edit permissions
        </button>
      </span>,
    ],
  }));

  const permRows: SmartRow[] = permissions.map((p) => ({
    group: p.category,
    text: [p.name, p.category, p.scope, p.description, p.status],
    cells: [
      <span key="n" className="font-medium">{p.name}</span>,
      <span key="c" className="text-brand-gray-500">{p.category}</span>,
      <span key="sc" className="rounded-full bg-[#f2f2f2] px-2 py-0.5 text-[11px] text-[#555]">{p.scope}</span>,
      <span key="d" className="max-w-[260px] text-brand-gray-500">{p.description}</span>,
      <span key="s" className="rounded-full bg-[#e7f7ee] px-2.5 py-1 text-[11px] font-medium text-[#34a853]">
        {p.status}
      </span>,
      <span key="a" className="flex items-center gap-3 text-[12px] font-medium">
        <button
          type="button"
          onClick={() => openPermModal(p.id)}
          className="text-brand-blue hover:opacity-70"
        >
          View
        </button>
      </span>,
    ],
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <ShieldCheck className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Roles &amp; Permissions</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Platform roles and what each one can do
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[13px]">
          {(['Roles', 'Permissions'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={cn(
                'rounded-full px-4 py-1.5 font-medium transition-colors',
                activeTab === t
                  ? 'bg-brand-blue text-white'
                  : 'bg-[#f2f2f2] text-brand-gray-500 hover:bg-[#e6e6e6]'
              )}
            >
              {t} {t === 'Roles' ? roles.length : permissions.length}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'Roles' ? (
        loading ? (
          <div className="rounded-[14px] bg-white p-8 text-center text-[14px] text-brand-gray-400">Loading roles…</div>
        ) : roles.length === 0 ? (
          <div className="rounded-[14px] bg-white p-6"><EmptyState label="roles" /></div>
        ) : (
          <SmartTable
            headers={['Role', 'Type', 'Scope', 'Permissions', 'Status', 'Action']}
            rows={roleRows}
            filterOptions={['Active', 'Inactive']}
            filterAll="All roles"
          />
        )
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <div className="flex items-center gap-2">
              <input
                className="h-[36px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue w-[160px]"
                placeholder="Filter by type…"
                value={permTypeFilter}
                onChange={(e) => { setPermTypeFilter(e.target.value); void handleFilterByType(e.target.value); }}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                className="h-[36px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue w-[160px]"
                placeholder="Lookup by code…"
                value={permCodeSearch}
                onChange={(e) => setPermCodeSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void handleSearchByCode(); }}
              />
              <button type="button" onClick={() => void handleSearchByCode()} className="h-[36px] rounded-[8px] bg-brand-blue px-3 text-[12px] font-medium text-white hover:opacity-90">Search</button>
            </div>
          </div>
          {permCodeResult && (
            <div className="mb-3 rounded-[10px] border border-[#ddd] bg-white p-3 text-[12px] flex items-center justify-between">
              <div>
                <span className="font-semibold">{permCodeResult.name ?? permCodeResult.code}</span>
                {permCodeResult.type && <span className="ml-2 text-brand-gray-500">({permCodeResult.type})</span>}
                {permCodeResult.description && <p className="text-brand-gray-500 mt-0.5">{permCodeResult.description}</p>}
              </div>
              <button type="button" onClick={() => setPermCodeResult(null)} className="text-brand-gray-400 hover:text-[#333]"><X className="size-4" /></button>
            </div>
          )}
          <SmartTable
            headers={['Permission', 'Category', 'Scope', 'Description', 'Status', 'Action']}
            rows={permRows}
            filterAll="All categories"
          />
        </>
      )}

      <RoleDetailDrawer
        roleId={selectedRoleId}
        preloadedRole={rawRoles.find((r) => String(r.id ?? r.code ?? '') === selectedRoleId) ?? null}
        open={roleDrawerOpen}
        onClose={() => setRoleDrawerOpen(false)}
      />

      <PermDetailModal
        permId={selectedPermId}
        open={permModalOpen}
        onClose={() => { setPermModalOpen(false); setSelectedPermId(null); }}
      />

    </div>
  );
}
