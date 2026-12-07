'use client';

import { useEffect, useState } from 'react';
import {
  getTenantCampaigns,
  createTenantCampaign,
  sendCampaign,
  cancelCampaign,
  deleteCampaign,
  type TenantCampaign,
} from '@/lib/api/tenant';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function NotificationCampaignsPage() {
  const [rows, setRows] = useState<TenantCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    messageId: '',
    notificationType: 'EMAIL',
    scheduledAt: '',
  });

  const load = () => {
    getTenantCampaigns()
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) { toast.error('Name is required.'); return; }
    setCreating(true);
    try {
      await createTenantCampaign({
        name: form.name,
        subject: form.messageId || undefined,
        notificationType: form.notificationType || undefined,
        scheduledAt: form.scheduledAt || undefined,
      });
      toast.success('Campaign scheduled.');
      setForm({ name: '', messageId: '', notificationType: 'EMAIL', scheduledAt: '' });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create campaign.');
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

  const statusColor = (status?: string) => {
    const s = String(status ?? '').toUpperCase();
    if (s === 'SENT' || s === 'COMPLETED') return 'bg-[#e6f9ee] text-[#22a45d]';
    if (s === 'CANCELLED') return 'bg-[#fff0ee] text-[#e53e3e]';
    if (s === 'SCHEDULED') return 'bg-[#e8f0fe] text-[#1a73e8]';
    return 'bg-[#f5f5f5] text-[#666]';
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-1">
          COMMUNICATIONS
        </p>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Notification campaigns</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Schedule, execute, monitor, cancel, and remove tenant campaigns.
        </p>
      </div>

      {/* New campaign form */}
      <div className="rounded-[14px] bg-white p-6">
        <form onSubmit={(e) => void handleCreate(e)} className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5 min-w-[160px] flex-1">
            <label className="text-[12px] font-medium text-[#333]">Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Campaign name"
              required
              className="h-[40px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
            />
          </div>
          <div className="flex flex-col gap-1.5 min-w-[140px] flex-1">
            <label className="text-[12px] font-medium text-[#333]">Message ID</label>
            <input
              value={form.messageId}
              onChange={(e) => setForm((p) => ({ ...p, messageId: e.target.value }))}
              placeholder="Message reference ID"
              className="h-[40px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[#333]">Channel</label>
            <select
              value={form.notificationType}
              onChange={(e) => setForm((p) => ({ ...p, notificationType: e.target.value }))}
              className="h-[40px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue bg-white"
            >
              <option value="EMAIL">EMAIL</option>
              <option value="SMS">SMS</option>
              <option value="PUSH">PUSH</option>
              <option value="IN_APP">IN_APP</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5 min-w-[180px]">
            <label className="text-[12px] font-medium text-[#333]">Scheduled time</label>
            <input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
              className="h-[40px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="h-[40px] shrink-0 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
          >
            {creating ? 'Scheduling…' : 'Schedule campaign'}
          </button>
        </form>
      </div>

      {/* Campaigns table */}
      <div className="rounded-[14px] bg-white p-6">
        {loading ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No campaigns yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[11px] font-semibold uppercase tracking-wide text-[#999]">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Channel</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Delivery</th>
                  <th className="pb-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const id = getId(row);
                  const isDraft = !row.status || row.status === 'DRAFT' || row.status === 'PENDING' || row.status === 'SCHEDULED';
                  return (
                    <tr key={id} className="border-t border-[#f2f2f2]">
                      <td className="py-3.5 pr-4 font-medium text-[#1a1a1a]">
                        {row.name || id.slice(0, 8)}
                      </td>
                      <td className="py-3.5 pr-4 text-brand-gray-500">
                        {row.notificationType || '—'}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-medium', statusColor(row.status))}>
                          {row.status || 'Draft'}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-brand-gray-500 text-[12px]">
                        {row.scheduledAt
                          ? new Date(row.scheduledAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : '—'}
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-3 text-[12px] font-medium">
                          {isDraft && id && (
                            <button
                              type="button"
                              onClick={() => execute(row)}
                              className="text-brand-blue hover:opacity-70"
                            >
                              Send
                            </button>
                          )}
                          {isDraft && id && (
                            <button
                              type="button"
                              onClick={() => cancel(row)}
                              className="text-brand-gray-500 hover:text-[#333]"
                            >
                              Cancel
                            </button>
                          )}
                          {id && (
                            <button
                              type="button"
                              onClick={() => remove(row)}
                              className="text-[#e53e3e] hover:opacity-70"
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
