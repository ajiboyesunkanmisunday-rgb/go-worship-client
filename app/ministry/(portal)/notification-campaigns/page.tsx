'use client';

import { useEffect, useState } from 'react';
import { Zap, Plus, Loader2 } from 'lucide-react';
import {
  getTenantCampaigns,
  createTenantCampaign,
  sendCampaign,
  cancelCampaign,
  deleteCampaign,
  type TenantCampaign,
} from '@/lib/api/tenant';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

const CHANNELS = ['EMAIL', 'SMS', 'PUSH', 'IN_APP'] as const;

export default function NotificationCampaignsPage() {
  const [rows, setRows] = useState<TenantCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', subject: '', body: '', notificationType: 'EMAIL', scheduledAt: '' });

  const load = () => {
    getTenantCampaigns()
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.body) { toast.error('Name and body are required.'); return; }
    setCreating(true);
    try {
      await createTenantCampaign({
        name: form.name,
        subject: form.subject || undefined,
        body: form.body,
        notificationType: form.notificationType || undefined,
        scheduledAt: form.scheduledAt || undefined,
      });
      toast.success('Campaign created.');
      setShowForm(false);
      setForm({ name: '', subject: '', body: '', notificationType: 'EMAIL', scheduledAt: '' });
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not create campaign.');
    } finally {
      setCreating(false);
    }
  };

  const getId = (row: TenantCampaign) => row.campaignId ?? row.id ?? '';

  const execute = (row: TenantCampaign) => {
    const id = getId(row);
    if (!id) return;
    sendCampaign(id)
      .then(() => { toast.success('Campaign sent.'); load(); })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not send.'));
  };

  const cancel = (row: TenantCampaign) => {
    const id = getId(row);
    if (!id) return;
    cancelCampaign(id)
      .then(() => { toast.success('Campaign cancelled.'); load(); })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not cancel.'));
  };

  const remove = (row: TenantCampaign) => {
    const id = getId(row);
    if (!id) return;
    deleteCampaign(id)
      .then(() => { toast.success('Campaign deleted.'); load(); })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not delete.'));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
            <Zap className="size-5 text-brand-blue" />
          </span>
          <div>
            <h1 className="text-[26px] font-bold lg:text-[32px]">Notification campaigns</h1>
            <p className="mt-1 text-[14px] text-brand-gray-500">
              Schedule and send targeted notification campaigns to your congregation.
            </p>
          </div>
        </div>
        <Button
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 gap-1.5"
        >
          <Plus className="size-4" />
          New campaign
        </Button>
      </div>

      {showForm && (
        <div className="rounded-[14px] border border-[#e9edff] bg-white p-6">
          <h2 className="mb-4 text-[16px] font-semibold">Create campaign</h2>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[#333]">Name *</label>
              <Input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Campaign name"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[#333]">Subject</label>
              <Input
                value={form.subject}
                onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="Email subject (optional)"
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-[13px] font-medium text-[#333]">Body *</label>
              <textarea
                value={form.body}
                onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
                placeholder="Message body"
                required
                rows={3}
                className="rounded-[8px] border border-[#e5e5e5] px-3 py-2 text-[13px] outline-none focus:border-brand-blue"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[#333]">Channel</label>
              <select
                value={form.notificationType}
                onChange={(e) => setForm((p) => ({ ...p, notificationType: e.target.value }))}
                className="h-10 rounded-[8px] border border-[#e5e5e5] px-3 text-[13px] outline-none focus:border-brand-blue"
              >
                {CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[#333]">Schedule (optional)</label>
              <Input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
              />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <Button type="submit" disabled={creating}>
                {creating && <Loader2 className="mr-2 size-4 animate-spin" />}
                Create campaign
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
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No campaigns yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[12px] font-medium text-brand-gray-500">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Channel</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Scheduled</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const id = getId(row);
                  const isDraft = !row.status || row.status === 'DRAFT' || row.status === 'PENDING';
                  const isSent = row.status === 'SENT' || row.status === 'COMPLETED';
                  return (
                    <tr key={id} className="border-b border-[#f9f9f9]">
                      <td className="py-3 pr-4 font-medium text-[#1a1a1a]">
                        {row.name || id.slice(0, 8)}
                      </td>
                      <td className="py-3 pr-4 text-brand-gray-500">{row.notificationType || '—'}</td>
                      <td className="py-3 pr-4">
                        <span className={cn(
                          'rounded-full px-2 py-0.5 text-[11px] font-medium',
                          isSent
                            ? 'bg-[#e6f9ee] text-[#22a45d]'
                            : row.status === 'CANCELLED'
                              ? 'bg-[#fff0ee] text-[#e53e3e]'
                              : 'bg-[#f5f5f5] text-brand-gray-500',
                        )}>
                          {row.status || 'Draft'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-brand-gray-500">
                        {row.scheduledAt ? formatDate(row.scheduledAt) : '—'}
                      </td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          {isDraft && id && (
                            <button
                              type="button"
                              onClick={() => execute(row)}
                              className="text-[12px] text-brand-blue hover:underline"
                            >
                              Send
                            </button>
                          )}
                          {isDraft && id && (
                            <button
                              type="button"
                              onClick={() => cancel(row)}
                              className="text-[12px] text-brand-gray-500 hover:text-[#333]"
                            >
                              Cancel
                            </button>
                          )}
                          {id && (
                            <button
                              type="button"
                              onClick={() => remove(row)}
                              className="text-[12px] text-[#e53e3e] hover:underline"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
