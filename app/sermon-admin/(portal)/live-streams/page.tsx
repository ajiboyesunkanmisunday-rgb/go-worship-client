'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { useState, useCallback, type FormEvent } from 'react';
import { Loader2, Radio, Pencil, Trash2, PlusCircle } from 'lucide-react';
import {
  getTenantLiveStreams,
  createTenantLiveStream,
  updateTenantLiveStream,
  deleteTenantLiveStream,
  type TenantLiveStream,
  type LiveStreamPayload,
} from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { ConfirmModal } from '@/components/shared/confirm-modal';

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  SCHEDULED: 'Scheduled',
  LIVE: 'Live',
  ENDED: 'Ended',
};

function statusColor(status?: string) {
  if (status === 'LIVE') return 'bg-[#fde8e8] text-[#e53e3e]';
  if (status === 'SCHEDULED') return 'bg-brand-blue/10 text-brand-blue';
  if (status === 'ENDED') return 'bg-[#f0f0f0] text-brand-gray-500';
  return 'bg-[#fff8e6] text-[#e6900a]';
}

function toLocalInput(iso?: string) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

function toIso(local: string) {
  if (!local) return '';
  try { return new Date(local).toISOString(); } catch { return local; }
}

const BLANK: LiveStreamPayload = {
  title: '',
  playerUrl: '',
  startAt: '',
  endAt: null,
  description: '',
  status: 'DRAFT',
  visibility: 'PUBLIC',
};

export default function LiveStreamsPage() {
  const [page, setPage] = useState(0);
  const list = useLoad(useCallback(() => getTenantLiveStreams(page), [page]));
  const streams = list.data?.content ?? [];
  const totalPages = list.data?.totalPages ?? 0;
  const [form, setForm] = useState<LiveStreamPayload>(BLANK);
  const [editing, setEditing] = useState<TenantLiveStream | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toRemove, setToRemove] = useState<TenantLiveStream | null>(null);

  const openNew = () => {
    setEditing(null);
    setForm(BLANK);
    setShowForm(true);
  };

  const openEdit = (s: TenantLiveStream) => {
    setEditing(s);
    setForm({
      title: s.title ?? '',
      playerUrl: s.playerUrl ?? '',
      startAt: toLocalInput(s.startAt),
      endAt: s.endAt ? toLocalInput(s.endAt) : null,
      description: s.description ?? '',
      status: s.status ?? 'DRAFT',
      visibility: s.visibility ?? 'PUBLIC',
    });
    setShowForm(true);
  };

  const handleDelete = async (s: TenantLiveStream) => {
    if (!s.id) return;
    setBusy(true);
    try {
      await deleteTenantLiveStream(s.id);
      toast.success('Live stream removed.');
      list.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload: LiveStreamPayload = {
        ...form,
        startAt: toIso(form.startAt),
        endAt: form.endAt ? toIso(form.endAt) : null,
      };
      if (editing?.id) {
        await updateTenantLiveStream(editing.id, payload);
        toast.success('Live stream updated.');
      } else {
        await createTenantLiveStream(payload);
        toast.success('Live stream created.');
      }
      setShowForm(false);
      list.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
            <Radio className="size-5 text-brand-blue" />
          </span>
          <div>
            <h1 className="text-page-title">Live streams</h1>
            <p className="text-page-subtitle">Schedule and manage live services.</p>
          </div>
        </div>
        <Button onClick={openNew} className="shrink-0">
          <PlusCircle className="mr-2 size-4" />
          New broadcast
        </Button>
      </div>

      {showForm && (
        <div className="surface p-6">
          <SectionHeading className="mb-4">{editing ? 'Edit live service' : 'Schedule a live service'}</SectionHeading>
          <p className="mb-4 text-[13px] text-brand-gray-500">
            Start your broadcast on YouTube or Vimeo, then paste the player URL here.
          </p>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="field-label">Service title *</label>
                <Input
                  required
                  maxLength={180}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Sunday Morning Worship"
                />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="field-label">YouTube / Vimeo player URL *</label>
                <Input
                  required
                  type="url"
                  maxLength={500}
                  value={form.playerUrl}
                  onChange={(e) => setForm((f) => ({ ...f, playerUrl: e.target.value }))}
                  placeholder="https://www.youtube.com/embed/..."
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="field-label">Starts (your local time) *</label>
                <Input
                  required
                  type="datetime-local"
                  value={form.startAt}
                  onChange={(e) => setForm((f) => ({ ...f, startAt: e.target.value }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="field-label">Ends (optional)</label>
                <Input
                  type="datetime-local"
                  value={form.endAt ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, endAt: e.target.value || null }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="field-label">Status</label>
                <NativeSelect
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  className="h-[40px]"
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="field-label">Audience</label>
                <NativeSelect
                  value={form.visibility}
                  onChange={(e) => setForm((f) => ({ ...f, visibility: e.target.value }))}
                  className="h-[40px]"
                >
                  <NativeSelectOption value="PUBLIC">Public</NativeSelectOption>
                  <NativeSelectOption value="INTERNAL_ONLY">Signed-in members only</NativeSelectOption>
                </NativeSelect>
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="field-label">Description</label>
                <Textarea
                  maxLength={2000}
                  value={form.description ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Brief description of this service"
                  className="min-h-[80px]"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                {editing ? 'Save changes' : 'Create broadcast'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={busy}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="surface p-6">
        {list.failed ? (
          <LoadError message="Live streams could not be loaded." onRetry={list.reload} />
        ) : list.loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-brand-blue" />
          </div>
        ) : streams.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-brand-gray-400">
            No live streams yet. Create your first broadcast above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="grid-table min-w-[600px]">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Start time</th>
                  <th>Status</th>
                  <th>Audience</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {streams.map((s) => (
                  <tr key={s.id} >
                    <td className="font-medium">{s.title}</td>
                    <td className="text-brand-gray-500">
                      {s.startAt ? new Date(s.startAt).toLocaleString() : '—'}
                    </td>
                    <td>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusColor(s.status)}`}>
                        {s.status ? (STATUS_LABELS[s.status] ?? s.status) : '—'}
                      </span>
                    </td>
                    <td className="text-brand-gray-500">
                      {s.visibility === 'INTERNAL_ONLY' ? 'Members' : 'Public'}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="flex size-8 items-center justify-center rounded-[6px] border border-[#e5e5e5] hover:bg-[#f5f5f5]"
                          aria-label="Edit"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setToRemove(s)}
                          disabled={busy}
                          className="flex size-8 items-center justify-center rounded-[6px] border border-[#e5e5e5] hover:bg-[#fff0ee] disabled:opacity-50"
                          aria-label="Delete"
                        >
                          <Trash2 className="size-3.5 text-[#e53e3e]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-[13px] text-brand-gray-500">
              Page {page + 1} of {totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        )}
      </div>
      <ConfirmModal
        open={toRemove !== null}
        onOpenChange={(open) => { if (!open) setToRemove(null); }}
        title="Remove this live stream?"
        description="The stream is removed from your site."
        confirmLabel="Remove"
        destructive
        busy={busy}
        onConfirm={() => {
          const stream = toRemove;
          setToRemove(null);
          if (stream) void handleDelete(stream);
        }}
      />
    </div>
  );
}
