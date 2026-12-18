'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { useState } from 'react';

import { TableCard } from '@/components/shared/table-card';
import { ActionCard, StatCard } from '@/components/ministry/shared';
import { useStepUp } from '@/components/ministry/use-step-up';
import { formatDate, publicationStatus } from '@/components/sermon-admin/content';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';
import { FolderPlus, Trash2 } from 'lucide-react';
import {
  getTenantSeries,
  getTenantSermons,
  deleteTenantSeries,
  publishTenantSeries,
  unpublishTenantSeries,
} from '@/lib/api/tenant';
import { toast } from 'sonner';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { EmptyState } from '@/components/shared/empty-state';
import { useUndoableDelete } from '@/components/shared/use-undoable-delete';

const STATUS_COLORS: Record<string, string> = {
  Published: 'text-[#34a853]',
  Draft: 'text-[#eb0000]',
};

const folderIcon = (
  <span className="flex size-9 items-center justify-center rounded-[8px] bg-[#22a45d]">
    <FolderPlus className="size-5 text-white" />
  </span>
);

export default function MinistryMediaPage() {
  const series = useLoad(getTenantSeries);
  const sermons = useLoad(getTenantSermons);
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const undoable = useUndoableDelete();

  async function change(action: () => Promise<unknown>, done: string, failure: string) {
    try {
      await runWithStepUp(action, () => {
        toast.success(done);
        series.reload();
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : failure);
    }
  }

  const deleteSeries = (id: string) =>
    undoable.remove(id, 'Series deleted.', async (restore) => {
      try {
        await runWithStepUp(
          () => deleteTenantSeries(id),
          () => series.reload(),
          restore
        );
      } catch (e) {
        restore();
        toast.error(e instanceof Error ? e.message : 'Could not delete the series.');
      }
    });

  const rows = (series.data ?? []).filter((s) => !undoable.hidden.has(s.id ?? s.seriesId ?? '')).map((s) => {
    const id = s.id ?? s.seriesId ?? '';
    return {
      id,
      name: s.title ?? 'Untitled series',
      description: s.description ?? '',
      sermons: sermons.data ? String(sermons.data.filter((x) => x.seriesId === id).length) : '—',
      status: publicationStatus(s),
      created: formatDate(s.createdAt),
    };
  });

  const statusData = ['Published', 'Draft']
    .map((name) => ({ name, value: rows.filter((r) => r.status === name).length }))
    .filter((d) => d.value > 0);
  const MEDIA_COLORS = ['#22a45d', '#eb0000'];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-page-title">Media</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard title="Total series" value={series.data ? String(rows.length) : '—'} variant="blue" />
        <StatCard title="Total sermons" value={sermons.data ? String(sermons.data.length) : '—'} variant="green" />
        <StatCard
          title="Draft sermons"
          value={sermons.data ? String(sermons.data.filter((s) => publicationStatus(s) === 'Draft').length) : '—'}
          variant="green"
        />
        <ActionCard href="/ministry/media/new" title="Add sermon" subtitle="Upload or record a sermon" icon={folderIcon} />
        <ActionCard href="/ministry/media/series/new" title="Create series" subtitle="Group sermons into a series" icon={folderIcon} />
      </div>

      {sermons.failed && <LoadError message="Sermons could not be loaded." onRetry={sermons.reload} />}

      {statusData.length > 0 && (
        <div className="surface p-6">
          <SectionHeading>Series by Status</SectionHeading>
          <p className="mt-0.5 text-[13px] text-brand-gray-500">Publication status breakdown</p>
          <div className="mt-4 h-[150px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [String(v), 'Series']} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={48} isAnimationActive={false}>
                  {statusData.map((d, i) => <Cell key={d.name} fill={MEDIA_COLORS[i % MEDIA_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {series.failed ? (
        <LoadError message="Series could not be loaded." onRetry={series.reload} />
      ) : (
        <TableCard title="Series">
          <table className="grid-table min-w-[820px]">
            <thead>
              <tr>
                {['Series', 'Description', 'Sermons', 'Status', 'Created', 'Action'].map((h) => (
                  <th key={h} >{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!series.data ? (
                <tr><td colSpan={6} className="text-center text-brand-gray-400">Loading series…</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6}><EmptyState title="No series found" compact /></td></tr>
              ) : rows.map((s) => (
                <tr key={s.id} >
                  <td>{s.name}</td>
                  <td>{s.description}</td>
                  <td>{s.sermons}</td>
                  <td className={cn('font-medium', STATUS_COLORS[s.status])}>{s.status}</td>
                  <td>{s.created}</td>
                  <td>
                    {s.id && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            void (s.status === 'Published'
                              ? change(() => unpublishTenantSeries(s.id), 'Series unpublished.', 'Could not unpublish the series.')
                              : change(() => publishTenantSeries(s.id), 'Series published.', 'Could not publish the series.'))
                          }
                          className="font-medium text-brand-blue hover:opacity-70"
                        >
                          {s.status === 'Published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(s.id)}
                          className="text-brand-gray-400 transition-colors hover:text-[#eb0000]"
                          aria-label={`Delete series ${s.name}`}
                          title="Delete series"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      <ConfirmModal
        open={deleteId !== null}
        title="Delete this series?"
        description="The series is removed. Its sermons stay in your library."
        confirmLabel="Delete"
        destructive
        onOpenChange={(open) => { if (!open) setDeleteId(null); }}
        onConfirm={() => {
          const id = deleteId;
          setDeleteId(null);
          if (id) deleteSeries(id);
        }}
      />
      {stepUpDialog}
    </div>
  );
}
