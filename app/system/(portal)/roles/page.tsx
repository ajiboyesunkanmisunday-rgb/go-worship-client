'use client';

import { useState, useEffect, useCallback } from 'react';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { cn } from '@/lib/utils';
import { ChevronRight, ClipboardList, Loader2, ShieldCheck, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  getSystemRoles,
  getSystemPermissions,
  getSystemRole,
  getSystemRolePermissions,
  updateSystemRole,
  updateSystemRolePermissions,
  getSystemPermissionById,
  getSystemPermissionByCode,
  getSystemPermissionsByType,
  activeLabel,
  type SystemRole,
  type SystemPermission,
} from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { assignablePermissions } from '@/lib/api/role-permissions';
import { LoadError } from '@/components/shared/load-error';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';

function statusClass(status: string) {
  if (status === 'Active') return 'bg-[#e7f7ee] text-[#34a853]';
  if (status === 'Inactive') return 'bg-[#fde8e8] text-[#eb0000]';
  return 'bg-[#f2f2f2] text-[#555]';
}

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

function PermDetail({ permId }: { permId: string }) {
  const { data: perm, failed, reload } = useLoad(useCallback(() => getSystemPermissionById(permId), [permId]));

  if (failed) {
    return <LoadError className="mt-5" message="This permission could not be loaded." onRetry={reload} />;
  }
  if (!perm) {
    return <div className="flex justify-center py-8"><Loader2 className="size-6 animate-spin text-brand-blue" /></div>;
  }
  return (
    <div className="mt-5 flex flex-col gap-4">
      <InfoRow label="Name" value={String(perm.name ?? '')} />
      <InfoRow label="Code" value={String(perm.code ?? '')} />
      <InfoRow label="Type" value={String(perm.permissionType ?? '')} />
      <InfoRow label="Description" value={String(perm.description ?? '')} />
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
          {permId && <PermDetail key={permId} permId={permId} />}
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
  onSaved,
}: {
  roleId: string | null;
  preloadedRole?: SystemRole | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [role, setRole] = useState<SystemRole | null>(null);
  const [allPerms, setAllPerms] = useState<SystemPermission[]>([]);
  const [assigned, setAssigned] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState(false);
  const [details, setDetails] = useState<{ name: string; description: string } | null>(null);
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
        // A failure here must reach the error state: saving an unloaded set would clear the role.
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
            setSaved(ids);
          });
      })
      .catch(() => { setLoadError(true); })
      .finally(() => setLoading(false));
  }, [roleId, preloadedRole]);

  useEffect(() => {
    if (open) load();
    else { setRole(null); setEditing(false); setDetails(null); setAssigned(new Set()); setLoadError(false); }
  }, [open, load]);

  const togglePerm = (permId: string) => {
    setAssigned((prev) => {
      const next = new Set(prev);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return next;
    });
  };

  const assignable = assignablePermissions(allPerms, role?.authorityScope);
  // Removing a permission from this role could leave nobody able to restore it.
  const locked = role?.code === 'SUPER_SYSTEM_ADMIN';

  const finishSave = () => {
    setEditing(false);
    setDetails(null);
    onSaved();
    load();
  };

  const save = async (request: () => Promise<unknown>, successMessage: string) => {
    setSaving(true);
    try {
      const result = await request();
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success(successMessage);
      finishSave();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const savePermissions = () => {
    if (!roleId) return;
    const permissionIds = assignable.map((p) => String(p.id)).filter((id) => assigned.has(id));
    void save(() => updateSystemRolePermissions(roleId, { permissionIds }), 'Role permissions updated.');
  };

  const saveDetails = () => {
    if (!roleId || !role || !details) return;
    void save(
      () =>
        updateSystemRole(roleId, {
          name: details.name.trim(),
          description: details.description.trim(),
          priority: role.priority,
          defaultForNewUsers: role.defaultForNewUsers,
          active: role.active,
        }),
      'Role details updated.'
    );
  };

  const cancelEditing = () => {
    setAssigned(saved);
    setEditing(false);
    setDetails(null);
  };

  const grouped = assignable.reduce<Record<string, SystemPermission[]>>((acc, p) => {
    const cat = String(p.resource ?? 'Other');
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
                {details ? (
                  <div className="mb-4 flex flex-col gap-3">
                    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[#333]">
                      Name
                      <input
                        value={details.name}
                        maxLength={150}
                        onChange={(e) => setDetails({ ...details, name: e.target.value })}
                        className="h-[40px] rounded-[8px] border border-[#ddd] px-3 font-normal outline-none focus:border-brand-blue"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[#333]">
                      Description
                      <textarea
                        value={details.description}
                        maxLength={500}
                        rows={3}
                        onChange={(e) => setDetails({ ...details, description: e.target.value })}
                        className="rounded-[8px] border border-[#ddd] px-3 py-2 font-normal outline-none focus:border-brand-blue"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="mb-4 flex flex-col gap-2">
                    <InfoRow label="Code" value={String(role?.code ?? '')} />
                    <InfoRow label="Scope" value={String(role?.authorityScope ?? '')} />
                    <InfoRow label="Authority" value={String(role?.authority ?? '')} />
                    <InfoRow label="Role type" value={String(role?.roleType ?? '')} />
                    <InfoRow label="Status" value={activeLabel(role?.active)} />
                  </div>
                )}

                <p className="mt-4 text-[13px] font-semibold text-[#333]">
                  Permissions
                  {editing && <span className="ml-2 text-[11px] font-normal text-brand-gray-500">(check to assign)</span>}
                </p>
                {locked && (
                  <p className="mt-1 text-[12px] text-brand-gray-500">
                    These permissions are locked so that you cannot lose access to the platform.
                    Choose another role to change what it can do.
                  </p>
                )}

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
                              'flex items-start gap-3 rounded-[8px] px-3 py-2.5 transition-colors',
                              editing ? 'cursor-pointer hover:bg-[#f4f7ff]' : checked && 'bg-[#f4f7ff]'
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!editing}
                              onChange={() => togglePerm(pid)}
                              className="mt-0.5 size-4 shrink-0 accent-brand-blue"
                            />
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

            {!loading && !loadError && (
              <div className="flex items-center justify-between gap-3 border-t border-[#eee] px-6 py-4">
                {editing || details ? (
                  <>
                    <button
                      type="button"
                      onClick={cancelEditing}
                      className="text-[13px] text-brand-gray-500 hover:opacity-70"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving || (details !== null && !details.name.trim())}
                      onClick={details ? saveDetails : savePermissions}
                      className="flex h-[38px] items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50"
                    >
                      {saving && <Loader2 className="size-4 animate-spin" />}
                      {saving ? 'Saving…' : details ? 'Save details' : 'Save permission assignments'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setDetails({ name: role?.name ?? '', description: role?.description ?? '' })}
                      className="h-[38px] rounded-[8px] border border-[#ddd] px-4 text-[13px] font-medium text-[#333] hover:bg-[#f5f5f5]"
                    >
                      Edit name and description
                    </button>
                    {!locked && (
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="flex h-[38px] items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white"
                      >
                        Edit permissions <ChevronRight className="size-4" />
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => { setChallenge(null); finishSave(); }}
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
  const roleList = useLoad(getSystemRoles);
  const permissionList = useLoad(getSystemPermissions);
  const [filteredByType, setFilteredByType] = useState<SystemPermission[] | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [selectedPermId, setSelectedPermId] = useState<string | null>(null);
  const [roleDrawerOpen, setRoleDrawerOpen] = useState(false);
  const [permModalOpen, setPermModalOpen] = useState(false);
  const [permTypeFilter, setPermTypeFilter] = useState('');
  const [permCodeSearch, setPermCodeSearch] = useState('');
  const [permCodeResult, setPermCodeResult] = useState<SystemPermission | null>(null);

  const roles = (roleList.data ?? [])
    .map((r) => ({
      id: String(r.id ?? r.code ?? ''),
      name: String(r.name ?? r.code ?? ''),
      type: String(r.roleType ?? '—'),
      scope: String(r.authorityScope ?? '—'),
      status: activeLabel(r.active),
    }))
    .filter((r) => r.name);

  const permissions = (filteredByType ?? permissionList.data ?? [])
    .map((p) => ({
      id: String(p.id ?? p.code ?? ''),
      name: String(p.name ?? p.code ?? ''),
      category: String(p.resource ?? '—'),
      scope: String(p.authorityScope ?? '—'),
      description: String(p.description ?? ''),
      status: activeLabel(p.active),
    }))
    .filter((p) => p.name);

  const openRoleDrawer = (id: string) => {
    setSelectedRoleId(id);
    setRoleDrawerOpen(true);
  };

  const openPermModal = (id: string) => {
    setSelectedPermId(id);
    setPermModalOpen(true);
  };

  const handleFilterByType = async (type: string) => {
    if (!type) { setFilteredByType(null); return; }
    try {
      setFilteredByType(await getSystemPermissionsByType(type));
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
    text: [r.name, r.type, r.scope, r.status],
    cells: [
      <span key="n" className="flex items-center gap-2 font-medium">
        <span className="flex size-7 items-center justify-center rounded-[6px] bg-[#e9f0ff]">
          <ShieldCheck className="size-3.5 text-brand-blue" />
        </span>
        {r.name}
      </span>,
      <span key="t" className="text-brand-gray-500">{r.type}</span>,
      <span key="sc" className="rounded-full bg-[#f2f2f2] px-2 py-0.5 text-[11px] text-[#555]">{r.scope}</span>,
      <span
        key="s"
        className={cn('rounded-full px-2.5 py-1 text-[11px] font-medium', statusClass(r.status))}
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
      <span key="s" className={cn('rounded-full px-2.5 py-1 text-[11px] font-medium', statusClass(p.status))}>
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
              {t} {t === 'Roles' ? roleList.data && roles.length : permissionList.data && permissions.length}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'Roles' ? (
        roleList.loading ? (
          <div className="rounded-[14px] bg-white p-8 text-center text-[14px] text-brand-gray-400">Loading roles…</div>
        ) : roleList.failed ? (
          <LoadError message="Roles could not be loaded." onRetry={roleList.reload} />
        ) : roles.length === 0 ? (
          <div className="rounded-[14px] bg-white p-6"><EmptyState label="roles" /></div>
        ) : (
          <SmartTable
            headers={['Role', 'Type', 'Scope', 'Status', 'Action']}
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
                {permCodeResult.permissionType && <span className="ml-2 text-brand-gray-500">({permCodeResult.permissionType})</span>}
                {permCodeResult.description && <p className="text-brand-gray-500 mt-0.5">{permCodeResult.description}</p>}
              </div>
              <button type="button" onClick={() => setPermCodeResult(null)} className="text-brand-gray-400 hover:text-[#333]"><X className="size-4" /></button>
            </div>
          )}
          {permissionList.loading ? (
            <div className="rounded-[14px] bg-white p-8 text-center text-[14px] text-brand-gray-400">Loading permissions…</div>
          ) : permissionList.failed ? (
            <LoadError message="Permissions could not be loaded." onRetry={permissionList.reload} />
          ) : (
            <SmartTable
              headers={['Permission', 'Category', 'Scope', 'Description', 'Status', 'Action']}
              rows={permRows}
              filterAll="All categories"
            />
          )}
        </>
      )}

      <RoleDetailDrawer
        roleId={selectedRoleId}
        preloadedRole={roleList.data?.find((r) => String(r.id ?? r.code ?? '') === selectedRoleId) ?? null}
        open={roleDrawerOpen}
        onClose={() => setRoleDrawerOpen(false)}
        onSaved={roleList.reload}
      />

      <PermDetailModal
        permId={selectedPermId}
        open={permModalOpen}
        onClose={() => { setPermModalOpen(false); setSelectedPermId(null); }}
      />

    </div>
  );
}
