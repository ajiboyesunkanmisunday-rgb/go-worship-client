'use client';

import { StackTabs } from '@/components/shared/stack-tabs';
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
  assignSystemRolePermissions,
  getSystemPermissionById,
  getSystemPermissionByCode,
  getSystemPermissionsByType,
  activeLabel,
  type SystemRole,
  type SystemPermission,
} from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { assignablePermissions, holdsExactly, permissionIdsOf } from '@/lib/api/role-permissions';
import { byRank, isSystemCreated } from '@/lib/platform-roles';
import { useViewOrder } from '@/lib/use-view-order';
import { LoadError } from '@/components/shared/load-error';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { Button } from '@/components/ui/button';

function statusClass(status: string) {
  if (status === 'Active') return 'bg-[#e7f7ee] text-[#34a853]';
  if (status === 'Inactive') return 'bg-[#fde8e8] text-[#eb0000]';
  return 'bg-[#f2f2f2] text-[#555]';
}

const rowId = (item: { id: string }) => item.id;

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
  const [details, setDetails] = useState<{ name: string; description: string } | null>(null);
  const [pendingIds, setPendingIds] = useState<string[] | null>(null);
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
            const ids = permissionIdsOf(rp);
            setAssigned(ids);
            setSaved(ids);
          });
      })
      .catch(() => { setLoadError(true); })
      .finally(() => setLoading(false));
  }, [roleId, preloadedRole]);

  useEffect(() => {
    if (open) load();
    else { setRole(null); setDetails(null); setPendingIds(null); setAssigned(new Set()); setSaved(new Set()); setLoadError(false); }
  }, [open, load]);

  const applicable = assignablePermissions(allPerms, role?.authorityScope);
  const locked = isSystemCreated([String(role?.code ?? '')]);

  const finishSave = () => {
    setDetails(null);
    onSaved();
    load();
  };

  const saveDetails = async () => {
    if (!roleId || !role || !details) return;
    setSaving(true);
    try {
      const result = await updateSystemRole(roleId, {
        name: details.name.trim(),
        description: details.description.trim(),
        priority: role.priority,
        defaultForNewUsers: role.defaultForNewUsers,
        active: role.active,
      });
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Role details updated.');
      finishSave();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const togglePermission = (permissionId: string) => {
    setAssigned((prev) => {
      const next = new Set(prev);
      if (next.has(permissionId)) next.delete(permissionId);
      else next.add(permissionId);
      return next;
    });
  };

  const applicableIds = applicable.map((p) => String(p.id ?? p.code ?? ''));
  const changeCount = applicableIds.filter((id) => assigned.has(id) !== saved.has(id)).length;
  const discardChanges = () => setAssigned(saved);

  const setCategory = (perms: SystemPermission[], on: boolean) => {
    setAssigned((prev) => {
      const next = new Set(prev);
      for (const p of perms) {
        const id = String(p.id ?? p.code ?? '');
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  };

  // The API answers with no body, so the saved permissions are read back before success is reported.
  const confirmAssigned = async (roleKey: string, permissionIds: string[]) => {
    const held = permissionIdsOf(await getSystemRolePermissions(roleKey));
    if (holdsExactly(held, permissionIds, applicableIds)) {
      toast.success('Permissions assigned.');
      finishSave();
    } else {
      toast.error('The permissions were not saved. Try again.');
      load();
    }
  };

  const assignPermissions = async (permissionIds: string[], verified = false) => {
    if (!roleId) return;
    setSaving(true);
    try {
      const result = await assignSystemRolePermissions(roleId, { permissionIds });
      if (isStepUpChallenge(result)) {
        if (verified) toast.error('The verification code did not unlock this change. Try again.');
        else { setPendingIds(permissionIds); setChallenge(result); }
        return;
      }
      await confirmAssigned(roleId, permissionIds);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'The permissions were not saved.');
    } finally {
      setSaving(false);
    }
  };

  const selectedPermissionIds = () => applicableIds.filter((id) => assigned.has(id));

  const grouped = applicable.reduce<Record<string, SystemPermission[]>>((acc, p) => {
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
                  className="tool-button mt-1 text-[#555]"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="flex flex-1 flex-col gap-0 overflow-y-auto px-6 py-5">
                {details ? (
                  <div className="mb-4 flex flex-col gap-3">
                    <label className="flex flex-col gap-1.5 field-label">
                      Name
                      <input
                        value={details.name}
                        maxLength={150}
                        onChange={(e) => setDetails({ ...details, name: e.target.value })}
                        className="field-control"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 field-label">
                      Description
                      <textarea
                        value={details.description}
                        maxLength={500}
                        rows={3}
                        onChange={(e) => setDetails({ ...details, description: e.target.value })}
                        className="field-control"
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

                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <p className="text-[13px] font-semibold text-[#333]">Permissions</p>
                  <p className="text-[12px] text-brand-gray-500" aria-live="polite">
                    {applicableIds.filter((id) => assigned.has(id)).length} of {applicableIds.length} assigned
                  </p>
                </div>
                {locked ? (
                  <p className="mt-1 text-[12px] text-brand-gray-500">
                    These permissions are locked so that you cannot lose access to the platform.
                    Choose another role to change what it can do.
                  </p>
                ) : (
                  <p className="mt-1 text-[12px] text-brand-gray-500">
                    Tick the permissions this role should have, then choose Save changes.
                  </p>
                )}

                {Object.entries(grouped).map(([cat, perms]) => (
                  <div key={cat} className="mt-3">
                    <div className="mb-1.5 flex items-center justify-between rounded bg-[#f4f7ff] px-2 py-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-blue">{cat}</p>
                      {!locked && (
                        <button
                          type="button"
                          onClick={() => setCategory(perms, !perms.every((p) => assigned.has(String(p.id ?? p.code ?? ''))))}
                          className="text-[11px] font-medium text-brand-blue hover:underline"
                        >
                          {perms.every((p) => assigned.has(String(p.id ?? p.code ?? ''))) ? 'Clear all' : 'Select all'}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      {perms.map((p) => {
                        const pid = String(p.id ?? p.code ?? '');
                        const checked = assigned.has(pid);
                        return (
                          <label
                            key={pid}
                            className={cn(
                              'flex items-start gap-3 rounded-[8px] px-3 py-2.5 transition-colors',
                              !locked && 'cursor-pointer hover:bg-[#f4f7ff]',
                              checked && 'bg-[#f4f7ff]'
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={locked}
                              onChange={() => togglePermission(pid)}
                              className="mt-0.5 size-4 shrink-0 accent-brand-blue"
                            />
                            <span className="flex flex-col">
                              <span className="field-label">{p.name ?? p.code}</span>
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
                {changeCount > 0 && !details ? (
                  <>
                    <button
                      type="button"
                      onClick={discardChanges}
                      className="text-[13px] text-brand-gray-500 hover:opacity-70"
                    >
                      Discard
                    </button>
                    <Button
                      type="button"
                      disabled={saving}
                      onClick={() => void assignPermissions(selectedPermissionIds())}
                      className="h-[38px]"
                    >
                      {saving && <Loader2 className="size-4 animate-spin" />}
                      {saving ? 'Saving…' : `Save changes (${changeCount})`}
                    </Button>
                  </>
                ) : details ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setDetails(null)}
                      className="text-[13px] text-brand-gray-500 hover:opacity-70"
                    >
                      Cancel
                    </button>
                    <Button
                      type="button"
                      disabled={saving || !details.name.trim()}
                      onClick={() => void saveDetails()}
                      className="h-[38px]"
                    >
                      {saving && <Loader2 className="size-4 animate-spin" />}
                      {saving ? 'Saving…' : 'Save details'}
                    </Button>
                  </>
                ) : locked ? (
                  <p className="text-[12px] text-brand-gray-500">
                    Created by the system. It cannot be edited or deleted.
                  </p>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setDetails({ name: role?.name ?? '', description: role?.description ?? '' })}
                      className="ml-auto h-9"
                    >
                      Edit name and description <ChevronRight className="size-4" />
                    </Button>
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
          onSuccess={() => {
            setChallenge(null);
            if (pendingIds) {
              const ids = pendingIds;
              setPendingIds(null);
              void assignPermissions(ids, true);
            } else finishSave();
          }}
          onClose={() => { setChallenge(null); setPendingIds(null); }}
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

  const rankedRoles = byRank(roleList.data ?? [])
    .map((r) => ({
      id: String(r.id ?? r.code ?? ''),
      name: String(r.name ?? r.code ?? ''),
      locked: isSystemCreated([String(r.code ?? '')]),
      type: String(r.roleType ?? '—'),
      scope: String(r.authorityScope ?? '—'),
      status: activeLabel(r.active),
    }))
    .filter((r) => r.name);
  const roleOrder = useViewOrder('roles', rankedRoles, rowId);
  const roles = roleOrder.ordered;

  const listedPermissions = (filteredByType ?? permissionList.data ?? [])
    .map((p) => ({
      id: String(p.id ?? p.code ?? ''),
      name: String(p.name ?? p.code ?? ''),
      category: String(p.resource ?? '—'),
      scope: String(p.authorityScope ?? '—'),
      description: String(p.description ?? ''),
      status: activeLabel(p.active),
    }))
    .filter((p) => p.name);
  const permissionOrder = useViewOrder('permissions', listedPermissions, rowId);
  const permissions = permissionOrder.ordered;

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
    id: r.id,
    group: r.status,
    text: [r.name, r.type, r.scope, r.status],
    cells: [
      <span key="n" className="flex items-center gap-2 font-medium">
        <span className="flex size-7 items-center justify-center rounded-[6px] bg-brand-blue/10">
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
          {r.locked ? 'View' : 'View / Assign permissions'}
        </button>
      </span>,
    ],
  }));

  const permRows: SmartRow[] = permissions.map((p) => ({
    id: p.id,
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
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <ShieldCheck className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-page-title">Roles &amp; permissions</h1>
          <p className="mt-1 text-page-subtitle">
            Platform roles and what each one can do
          </p>
        </div>
      </div>

      <StackTabs
        tabs={['Roles', 'Permissions'] as const}
        value={activeTab}
        onChange={setActiveTab}
        label="Roles and permissions"
        renderLabel={(t) => `${t} ${t === 'Roles' ? (roleList.data ? roles.length : '') : permissionList.data ? permissions.length : ''}`.trim()}
      >
      {activeTab === 'Roles' ? (
        roleList.loading ? (
          <div className="surface p-8 text-center text-[14px] text-brand-gray-400">Loading roles…</div>
        ) : roleList.failed ? (
          <LoadError message="Roles could not be loaded." onRetry={roleList.reload} />
        ) : roles.length === 0 ? (
          <div className="surface p-6"><EmptyState label="roles" /></div>
        ) : (
          <SmartTable
            headers={['Role', 'Type', 'Scope', 'Status', 'Action']}
            rows={roleRows}
            filterOptions={['Active', 'Inactive']}
            filterAll="All roles"
            reorder={{ onMove: roleOrder.move, onReset: roleOrder.reset, arranged: roleOrder.arranged }}
          />
        )
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <div className="flex items-center gap-2">
              <input
                className="field-control w-[160px]"
                placeholder="Filter by type…"
                value={permTypeFilter}
                onChange={(e) => { setPermTypeFilter(e.target.value); void handleFilterByType(e.target.value); }}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                className="field-control w-[160px]"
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
            <div className="surface p-8 text-center text-[14px] text-brand-gray-400">Loading permissions…</div>
          ) : permissionList.failed ? (
            <LoadError message="Permissions could not be loaded." onRetry={permissionList.reload} />
          ) : (
            <SmartTable
              headers={['Permission', 'Category', 'Scope', 'Description', 'Status', 'Action']}
              rows={permRows}
              filterAll="All categories"
              reorder={{ onMove: permissionOrder.move, onReset: permissionOrder.reset, arranged: permissionOrder.arranged }}
            />
          )}
        </>
      )}
      </StackTabs>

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
