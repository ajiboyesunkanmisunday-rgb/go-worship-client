'use client';

import { useState } from 'react';
import {
  getTenantCampaigns,
  createTenantCampaign,
  sendCampaign,
  cancelCampaign,
  type CreateCampaignPayload,
  type TenantCampaign,
} from '@/lib/api/tenant';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import { ListSearch } from '@/components/shared/list-search';
import { matchesSearch } from '@/lib/list-search';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const CHANNELS: { value: CreateCampaignPayload['notificationType']; label: string }[] = [
  { value: 'CUSTOM_EMAIL', label: 'Email' },
  { value: 'CUSTOM_SMS', label: 'SMS' },
  { value: 'IN_APP_COMMUNICATION', label: 'In-app' },
];

const AUDIENCES: { value: CreateCampaignPayload['audienceType']; label: string }[] = [
  { value: 'ALL_USERS', label: 'Everyone' },
  { value: 'CUSTOMERS', label: 'Members' },
  { value: 'STAFF', label: 'Staff' },
  { value: 'GUESTS', label: 'Guests' },
  { value: 'DONORS', label: 'Donors' },
];

const EMPTY_FORM = {
  name: '',
  subject: '',
  body: '',
  notificationType: CHANNELS[0].value,
  audienceType: AUDIENCES[0].value,
  scheduledAt: '',
};

const FIELD = 'rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] outline-none focus:border-brand-blue';

function statusColor(status?: string) {
  const s = String(status ?? '').toUpperCase();
  if (s === 'SENT' || s === 'COMPLETED') return 'bg-[#e6f9ee] text-[#22a45d]';
  if (s === 'CANCELLED' || s === 'CANCELED' || s === 'FAILED') return 'bg-[#fff0ee] text-[#e53e3e]';
  if (s === 'SCHEDULED') return 'bg-[#e8f0fe] text-[#1a73e8]';
  return 'bg-[#f5f5f5] text-[#666]';
}

export default function NotificationCampaignsPage() {
  const campaigns = useLoad(getTenantCampaigns);
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const shown = (campaigns.data ?? []).filter((row) => matchesSearch(query, row.name, row.status));
  const [form, setForm] = useState(EMPTY_FORM);
  const [pending, setPending] = useState<{ action: 'send' | 'cancel'; id: string } | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    const body = form.body.trim();
    const subject = form.subject.trim();
    if (!name || !body) {
      toast.error('Enter a campaign name and a message.');
      return;
    }
    if (form.notificationType === 'CUSTOM_EMAIL' && !subject) {
      toast.error('Enter a subject for the email.');
      return;
    }
    const sendAt = form.scheduledAt ? new Date(form.scheduledAt) : null;
    if (sendAt && !(sendAt.getTime() > Date.now())) {
      toast.error('Choose a send time in the future.');
      return;
    }
    setCreating(true);
    try {
      await runWithStepUp(
        () => createTenantCampaign({
          name,
          body,
          subject: subject || undefined,
          notificationType: form.notificationType,
          audienceType: form.audienceType,
          scheduledAt: sendAt?.toISOString(),
        }),
        () => {
          toast.success(sendAt ? 'Campaign scheduled.' : 'Campaign saved. Use Send to deliver it.');
          setForm(EMPTY_FORM);
          campaigns.reload();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create campaign.');
    } finally {
      setCreating(false);
    }
  };

  const getId = (row: TenantCampaign) => row.campaignId ?? row.id ?? '';

  const confirmPending = async () => {
    if (!pending) return;
    const { action, id } = pending;
    setPending(null);
    try {
      await runWithStepUp(
        () => (action === 'send' ? sendCampaign(id) : cancelCampaign(id)),
        () => {
          toast.success(action === 'send' ? 'Campaign sent.' : 'Campaign cancelled.');
          campaigns.reload();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Could not ${action} the campaign.`);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-1">
          COMMUNICATIONS
        </p>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Notification campaigns</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Create, schedule, send and cancel campaigns.
        </p>
      </div>

      <div className="rounded-[14px] bg-white p-6">
        <form onSubmit={(e) => void handleCreate(e)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Name
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Campaign name"
              required
              className={cn(FIELD, 'h-[40px]')}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Subject
            <input
              value={form.subject}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
              required={form.notificationType === 'CUSTOM_EMAIL'}
              className={cn(FIELD, 'h-[40px]')}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333] md:col-span-2">
            Message
            <textarea
              value={form.body}
              onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
              required
              rows={4}
              className={cn(FIELD, 'py-2.5')}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Channel
            <select
              value={form.notificationType}
              onChange={(e) => setForm((p) => ({ ...p, notificationType: e.target.value as CreateCampaignPayload['notificationType'] }))}
              className={cn(FIELD, 'h-[40px]')}
            >
              {CHANNELS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Audience
            <select
              value={form.audienceType}
              onChange={(e) => setForm((p) => ({ ...p, audienceType: e.target.value as CreateCampaignPayload['audienceType'] }))}
              className={cn(FIELD, 'h-[40px]')}
            >
              {AUDIENCES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Send at (optional, your local time)
            <input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
              className={cn(FIELD, 'h-[40px]')}
            />
          </label>
          <button
            type="submit"
            disabled={creating}
            className="h-[40px] self-end rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
          >
            {creating ? 'Saving…' : form.scheduledAt ? 'Schedule campaign' : 'Save campaign'}
          </button>
        </form>
      </div>

      <ListSearch value={query} onChange={setQuery} label="Search campaigns" />

      <div className="rounded-[14px] bg-white p-6">
        {campaigns.failed ? (
          <LoadError message="Campaigns could not be loaded." onRetry={campaigns.reload} />
        ) : !campaigns.data ? (
          <p role="status" className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : campaigns.data.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No campaigns yet.</p>
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No campaigns match “{query.trim()}”.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[11px] font-semibold uppercase tracking-wide text-[#999]">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Channel</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Scheduled for</th>
                  <th className="pb-3 pr-4">Delivery</th>
                  <th className="pb-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => {
                  const id = getId(row);
                  const open = ['', 'DRAFT', 'PENDING', 'SCHEDULED'].includes(row.status ?? '');
                  return (
                    <tr key={id} className="border-t border-[#f2f2f2]">
                      <td className="py-3.5 pr-4 font-medium text-[#1a1a1a]">
                        {row.name || id.slice(0, 8)}
                      </td>
                      <td className="py-3.5 pr-4 text-brand-gray-500">
                        {CHANNELS.find((c) => c.value === row.notificationType)?.label ?? row.notificationType ?? '—'}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-medium', statusColor(row.status))}>
                          {row.status || '—'}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-brand-gray-500 text-[12px]">
                        {row.scheduledAt
                          ? new Date(row.scheduledAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : '—'}
                      </td>
                      <td className="py-3.5 pr-4 text-[12px] text-brand-gray-500">
                        {row.successfulDeliveries || row.failedDeliveries
                          ? `${row.successfulDeliveries ?? 0} sent, ${row.failedDeliveries ?? 0} failed`
                          : '—'}
                      </td>
                      <td className="py-3.5">
                        {open && id && (
                          <div className="flex items-center gap-3 text-[12px] font-medium">
                            <button
                              type="button"
                              onClick={() => setPending({ action: 'send', id })}
                              className="text-brand-blue hover:opacity-70"
                            >
                              Send
                            </button>
                            <button
                              type="button"
                              onClick={() => setPending({ action: 'cancel', id })}
                              className="text-[#e53e3e] hover:opacity-70"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={pending !== null}
        onOpenChange={(v) => { if (!v) setPending(null); }}
        onConfirm={() => void confirmPending()}
      />
      {stepUpDialog}
    </div>
  );
}
