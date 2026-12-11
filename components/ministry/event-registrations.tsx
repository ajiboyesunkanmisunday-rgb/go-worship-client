'use client';

import { Fragment, useCallback, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import {
  cancelEventRegistration,
  checkInEventRegistration,
  getEventRegistration,
  getEventRegistrations,
  type EventRegistration,
} from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

export function formatTimestamp(value?: string): string {
  return value
    ? new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '—';
}

const NOTE = 'py-8 text-center text-[13px] text-brand-gray-500';

/** The people registered for one event, with check-in and cancellation. */
export function EventRegistrations({ eventId }: { eventId: string }) {
  const load = useCallback(() => getEventRegistrations(eventId), [eventId]);
  const { data, loading, failed, reload } = useLoad(load);
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const [expanded, setExpanded] = useState<{ id: string; detail?: EventRegistration } | null>(null);
  const [toCancel, setToCancel] = useState<string | null>(null);

  function toggle(id: string) {
    if (expanded?.id === id) {
      setExpanded(null);
      return;
    }
    setExpanded({ id });
    getEventRegistration(id)
      .then((detail) => setExpanded((open) => (open?.id === id ? { id, detail } : open)))
      .catch(() => {
        setExpanded(null);
        toast.error('Could not load the registration.');
      });
  }

  async function change(action: () => Promise<unknown>, done: string, problem: string) {
    try {
      await runWithStepUp(action, () => {
        toast.success(done);
        reload();
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : problem);
    }
  }

  return (
    <>
      {loading ? (
        <p role="status" className={NOTE}>Loading…</p>
      ) : failed || !data ? (
        <LoadError message="Registrations could not be loaded." onRetry={reload} />
      ) : data.length === 0 ? (
        <p className={NOTE}>No registrations yet.</p>
      ) : (
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="text-left text-[11px] text-brand-gray-500">
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Email</th>
              <th className="pb-2 font-medium">Status</th>
              <th className="pb-2 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r, i) => (
              <Fragment key={r.id ?? i}>
                <tr className="border-t border-[#f2f2f2]">
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => r.id && toggle(r.id)}
                      aria-expanded={expanded?.id === r.id}
                      className="text-left hover:underline"
                    >
                      {r.fullName || '—'}
                    </button>
                  </td>
                  <td className="py-2.5 text-brand-gray-500">{r.email || '—'}</td>
                  <td className="py-2.5">{r.status || '—'}</td>
                  <td className="py-2.5">
                    {r.id && r.status === 'REGISTERED' && (
                      <button
                        type="button"
                        onClick={() => void change(() => checkInEventRegistration(r.id!), 'Checked in.', 'Could not check in.')}
                        className="mr-3 text-[11px] font-medium text-brand-blue hover:underline"
                      >
                        Check in
                      </button>
                    )}
                    {r.id && (
                      <Link
                        href={`/ministry/visitor-follow-ups?event=${encodeURIComponent(eventId)}&registration=${encodeURIComponent(r.id)}`}
                        className="mr-3 text-[11px] font-medium text-brand-blue hover:underline"
                      >
                        Plan follow-up
                      </Link>
                    )}
                    {r.id && r.status !== 'CANCELLED' && r.status !== 'CANCELED' && (
                      <button
                        type="button"
                        onClick={() => setToCancel(r.id!)}
                        className="text-[11px] font-medium text-[#eb0000] hover:underline"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
                {expanded && expanded.id === r.id && (
                  <tr className="bg-[#f9fafb]">
                    <td colSpan={4} className="px-2 py-2 text-[11px] text-brand-gray-500">
                      {expanded.detail
                        ? `Phone: ${expanded.detail.phone || '—'} | Checked in: ${formatTimestamp(expanded.detail.checkedInAt)}`
                        : 'Loading…'}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      )}

      <ConfirmModal
        open={toCancel !== null}
        onOpenChange={(open) => { if (!open) setToCancel(null); }}
        onConfirm={() => {
          const id = toCancel;
          setToCancel(null);
          if (id) void change(() => cancelEventRegistration(id), 'Registration cancelled.', 'Could not cancel registration.');
        }}
      />
      {stepUpDialog}
    </>
  );
}
