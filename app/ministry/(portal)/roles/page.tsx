'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, Plus, Loader2, Trash2 } from 'lucide-react';
import {
  getTenantRoles,
  createTenantRole,
  deleteTenantRole,
  type TenantRole,
} from '@/lib/api/tenant';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { toast } from 'sonner';

export default function MinistryRolesPage() {
  const [roles, setRoles] = useState<TenantRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [toDelete, setToDelete] = useState<TenantRole | null>(null);

  const load = () => {
    getTenantRoles()
      .then(setRoles)
      .catch(() => setRoles([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Role name is required.'); return; }
    setCreating(true);
    try {
      await createTenantRole({
        name: form.name.trim(),
        code: form.code.trim() || undefined,
        description: form.description.trim() || undefined,
      });
      toast.success('Role created.');
      setShowForm(false);
      setForm({ name: '', code: '', description: '' });
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not create role.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = () => {
    const role = toDelete;
    if (!role) return;
    const id = role.id ?? '';
    if (!id) { setToDelete(null); return; }
    deleteTenantRole(id)
      .then(() => { toast.success('Role deleted.'); load(); })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not delete role.'))
      .finally(() => setToDelete(null));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
            <ShieldCheck className="size-5 text-brand-blue" />
          </span>
          <div>
            <h1 className="text-[26px] font-bold lg:text-[32px]">Roles</h1>
            <p className="mt-1 text-[14px] text-brand-gray-500">
              Manage the roles that can be assigned to users in your organisation.
            </p>
          </div>
        </div>
        <Button onClick={() => setShowForm((v) => !v)} className="shrink-0 gap-1.5">
          <Plus className="size-4" />
          New role
        </Button>
      </div>

      {showForm && (
        <div className="rounded-[14px] border border-[#e9edff] bg-white p-6">
          <h2 className="mb-4 text-[16px] font-semibold">Create role</h2>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[#333]">Name *</label>
              <Input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Finance Lead"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[#333]">Code</label>
              <Input
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="e.g. FINANCE_LEAD (optional)"
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-[13px] font-medium text-[#333]">Description</label>
              <Input
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="What this role is for (optional)"
              />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <Button type="submit" disabled={creating}>
                {creating && <Loader2 className="mr-2 size-4 animate-spin" />}
                Create role
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-[14px] bg-white p-6">
        {loading ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : roles.length === 0 ? (
          <div className="py-10 text-center">
            <ShieldCheck className="mx-auto mb-3 size-10 text-brand-gray-300" />
            <p className="text-[14px] text-brand-gray-500">No roles yet.</p>
            <p className="mt-1 text-[13px] text-brand-gray-400">
              Create a role to assign to your organisation&apos;s users.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[12px] font-medium text-brand-gray-500">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Code</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3 pr-4">Description</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role.id ?? role.code} className="border-b border-[#f9f9f9]">
                    <td className="py-3 pr-4 font-medium text-[#1a1a1a]">{role.name || '—'}</td>
                    <td className="py-3 pr-4 font-mono text-[12px] text-brand-gray-500">{role.code || '—'}</td>
                    <td className="py-3 pr-4 text-brand-gray-500">{role.type || '—'}</td>
                    <td className="py-3 pr-4 text-brand-gray-500">{role.description || '—'}</td>
                    <td className="py-3">
                      {role.id && (
                        <button
                          type="button"
                          onClick={() => setToDelete(role)}
                          className="flex items-center gap-1 text-[12px] text-[#e53e3e] hover:underline"
                        >
                          <Trash2 className="size-3.5" />
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!toDelete}
        onOpenChange={(open) => { if (!open) setToDelete(null); }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
