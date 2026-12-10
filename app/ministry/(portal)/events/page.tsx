'use client';

import { useStepUp } from '@/components/ministry/use-step-up';
import { LoadError } from '@/components/shared/load-error';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { TableCard } from '@/components/shared/table-card';
import { ActionCard, StatCard } from '@/components/ministry/shared';
import { cn } from '@/lib/utils';
import { ChevronDown, Plus, X, Users } from 'lucide-react';
import {
  getTenantEvents,
  getTenantEvent,
  publishTenantEvent,
  unpublishTenantEvent,
  archiveTenantEvent,
  updateTenantEvent,
  recordEventAttendance,
  getEventAttendance,
  getEventRegistrations,
  getEventRegistration,
  cancelEventRegistration,
  checkInEventRegistration,
  generateEventOccurrences,
  type EventAttendanceRecord,
  type EventRecurrenceFrequency,
  type TenantEvent,
  type EventRegistration,
  type CreateEventPayload,
} from '@/lib/api/tenant';
import { Fragment, useCallback, useEffect, useState, useRef } from 'react';
import { toast } from 'sonner';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import * as Dialog from '@radix-ui/react-dialog';

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CANCELED: 'Canceled',
  ARCHIVED: 'Archived',
};

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'text-brand-blue',
  PUBLISHED: 'text-[#34a853]',
  IN_PROGRESS: 'text-[#ff8d28]',
  COMPLETED: 'text-[#34a853]',
  CANCELED: 'text-[#eb0000]',
  ARCHIVED: 'text-brand-gray-400',
};

type EventModal =
  | { type: 'attendance'; event: TenantEvent }
  | { type: 'registrations'; event: TenantEvent }
  | { type: 'edit'; event: TenantEvent }
  | { type: 'detail'; event: TenantEvent };

function isUpcoming(event: TenantEvent): boolean {
  const start = new Date(`${event.eventDate}T${event.eventTime || '00:00'}`);
  return Number.isFinite(start.getTime()) && start.getTime() > Date.now();
}

function EventActionsMenu({ event, onStatusChange, onEdit, onView, onRepeat }: { event: TenantEvent; onStatusChange: (id: string, status: string) => void; onEdit: (e: TenantEvent) => void; onView: (e: TenantEvent) => void; onRepeat: (e: TenantEvent) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const status = event.status.toUpperCase();
  const isPublished = status === 'PUBLISHED';
  const isArchived = status === 'ARCHIVED';

  async function run(label: string, fn: () => Promise<unknown>, newStatus: string) {
    setOpen(false);
    try {
      await runWithStepUp(fn, () => {
        toast.success(`${label} successful`);
        onStatusChange(event.id, newStatus);
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : `${label} failed`);
    }
  }

  const items = [
    { label: 'View', handler: () => { setOpen(false); onView(event); } },
    { label: 'Edit', handler: () => { setOpen(false); onEdit(event); } },
    ...(isPublished
      ? [{ label: 'Unpublish', handler: () => run('Unpublish', () => unpublishTenantEvent(event.id), 'Draft') }]
      : [{ label: 'Publish', handler: () => run('Publish', () => publishTenantEvent(event.id), 'Published') }]
    ),
    ...(!isArchived && !event.recurrenceRootId && !event.recurrenceRule && isUpcoming(event)
      ? [{ label: 'Repeat event', handler: () => { setOpen(false); onRepeat(event); } }]
      : []
    ),
    ...(!isArchived
      ? [{ label: 'Archive', handler: () => run('Archive', () => archiveTenantEvent(event.id), 'Archived'), danger: true }]
      : []
    ),
  ];

  if (items.length === 0) return null;

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 rounded-[6px] border border-[#e5e5e5] bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-[#f5f5f5]"
      >
        Actions <ChevronDown className="size-3" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-1 w-36 overflow-hidden rounded-[8px] border border-[#e5e5e5] bg-white shadow-lg">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.handler}
              className={cn(
                'w-full px-3 py-2 text-left text-[12px] transition-colors hover:bg-[#f5f5f5]',
                item.danger ? 'text-[#eb0000]' : 'text-[#333]'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      {stepUpDialog}
    </div>
  );
}

function formatTimestamp(value?: string): string {
  return value
    ? new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '—';
}

function AttendancePanel({ eventId }: { eventId: string }) {
  const [data, setData] = useState<{ records: EventAttendanceRecord[]; registrants: EventRegistration[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState('');
  const [saving, setSaving] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const load = useCallback(() => {
    Promise.all([getEventAttendance(eventId), getEventRegistrations(eventId)])
      .then(([records, registrants]) => {
        setData({ records, registrants });
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [eventId]);

  useEffect(() => { load(); }, [load]);

  if (failed) return <LoadError message="Attendance could not be loaded." onRetry={load} className="mx-6 mb-6 w-auto" />;
  if (!data) return <p className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>;

  const person = (userProfileId?: string) =>
    data.registrants.find((r) => r.userProfileId && r.userProfileId === userProfileId);
  const recorded = new Set(data.records.map((r) => r.userProfileId));
  const unrecorded = data.registrants.filter(
    (r) => r.userProfileId && !recorded.has(r.userProfileId) && r.status !== 'CANCELLED'
  );

  async function record() {
    if (!selected) return;
    setSaving(true);
    try {
      await runWithStepUp(
        () => recordEventAttendance({
          event: { id: eventId },
          userProfileId: selected,
          status: 'PRESENT',
          source: 'ADMIN',
          checkInAt: new Date().toISOString(),
        }),
        () => {
          toast.success('Attendance recorded.');
          setSelected('');
          load();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not record attendance.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 px-6 pb-3">
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          aria-label="Registered person to mark present"
          disabled={unrecorded.length === 0}
          className="h-[36px] flex-1 rounded-[8px] border border-[#ddd] bg-white px-3 text-[12px] outline-none focus:border-brand-blue disabled:opacity-50"
        >
          <option value="">
            {unrecorded.length === 0 ? 'No registered people left to mark' : 'Select a registered person'}
          </option>
          {unrecorded.map((r) => (
            <option key={r.userProfileId} value={r.userProfileId}>{r.fullName || r.email}</option>
          ))}
        </select>
        <button
          type="button"
          disabled={!selected || saving}
          onClick={() => void record()}
          className="h-[36px] rounded-[8px] bg-brand-blue px-3 text-[12px] font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          Mark present
        </button>
      </div>
      <div className="overflow-y-auto px-6 pb-6">
        {data.records.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-brand-gray-500">No attendance recorded yet.</p>
        ) : (
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="text-left text-[11px] text-brand-gray-500">
                <th className="pb-2 font-medium">Name</th>
                <th className="pb-2 font-medium">Email</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Checked in</th>
              </tr>
            </thead>
            <tbody>
              {data.records.map((r, i) => (
                <tr key={r.id ?? i} className="border-t border-[#f2f2f2]">
                  <td className="py-2.5">{person(r.userProfileId)?.fullName || 'Name not available'}</td>
                  <td className="py-2.5 text-brand-gray-500">{person(r.userProfileId)?.email || '—'}</td>
                  <td className="py-2.5">{r.status || '—'}</td>
                  <td className="py-2.5">{formatTimestamp(r.checkInAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {stepUpDialog}
    </>
  );
}

export default function MinistryEventsPage() {
  const [events, setEvents] = useState<TenantEvent[] | null>(null);
  const [eventsFailed, setEventsFailed] = useState(false);
  const [modalFailed, setModalFailed] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const [modal, setModal] = useState<EventModal | null>(null);
  const [modalData, setModalData] = useState<EventRegistration[]>([]);
  const [registrationToCancel, setRegistrationToCancel] = useState<{ eventId: string; regId: string } | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [expandedRegId, setExpandedRegId] = useState<string | null>(null);
  const [expandedRegDetail, setExpandedRegDetail] = useState<EventRegistration | null>(null);
  type EditFormState = { name?: string; location?: string; eventDate?: string; eventTime?: string };
  const [editForm, setEditForm] = useState<EditFormState>({});
  const [editSaving, setEditSaving] = useState(false);
  const [detailEventData, setDetailEventData] = useState<TenantEvent | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [repeatEvent, setRepeatEvent] = useState<TenantEvent | null>(null);
  const [repeatSaving, setRepeatSaving] = useState(false);
  const [repeatForm, setRepeatForm] = useState({
    frequency: 'WEEKLY' as EventRecurrenceFrequency,
    interval: 1,
    count: 4,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

  const loadEvents = useCallback(() => {
    getTenantEvents()
      .then((data) => {
        setEvents(data);
        setEventsFailed(false);
      })
      .catch(() => setEventsFailed(true));
  }, []);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  function handleStatusChange(id: string, newStatus: string) {
    setEvents((prev) => prev?.map((e) => e.id === id ? { ...e, status: newStatus } : e) ?? null);
  }

  function loadRegistrations(eventId: string) {
    setModalData([]);
    setModalFailed(false);
    setModalLoading(true);
    getEventRegistrations(eventId)
      .then((arr) => setModalData(arr))
      .catch(() => setModalFailed(true))
      .finally(() => setModalLoading(false));
  }

  function openRegistrations(event: TenantEvent) {
    setModal({ type: 'registrations', event });
    setExpandedRegId(null);
    loadRegistrations(event.id);
  }

  function openEdit(event: TenantEvent) {
    setEditForm({ name: event.name, location: event.location, eventDate: event.eventDate, eventTime: event.eventTime });
    setModal({ type: 'edit', event });
  }

  function openDetail(event: TenantEvent) {
    setDetailEventData(null);
    setDetailLoading(true);
    setModal({ type: 'detail', event });
    getTenantEvent(event.id)
      .then((fresh) => { if (fresh) setDetailEventData(fresh); })
      .catch(() => toast.error('Could not load event detail.'))
      .finally(() => setDetailLoading(false));
  }

  async function handleSaveEdit() {
    if (modal?.type !== 'edit') return;
    setEditSaving(true);
    try {
      const { eventDate, eventTime, ...rest } = editForm;
      const startAt = eventDate
        ? new Date(`${eventDate}T${eventTime || '00:00'}`).toISOString()
        : undefined;
      const payload: Partial<CreateEventPayload> = { ...rest, ...(startAt ? { startAt } : {}) };
      const eventId = modal.event.id;
      await runWithStepUp(
        () => updateTenantEvent(eventId, payload),
        () => {
          toast.success('Event updated.');
          setModal(null);
          loadEvents();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update event.');
    } finally {
      setEditSaving(false);
    }
  }

  function handleExpandRegistration(regId: string) {
    if (expandedRegId === regId) {
      setExpandedRegId(null);
      setExpandedRegDetail(null);
      return;
    }
    setExpandedRegId(regId);
    setExpandedRegDetail(null);
    getEventRegistration(regId).then(setExpandedRegDetail).catch(() => {
      setExpandedRegId(null);
      toast.error('Could not load the registration.');
    });
  }

  function openRepeat(event: TenantEvent) {
    setRepeatEvent(event);
  }

  async function handleGenerateOccurrences(e: React.FormEvent) {
    e.preventDefault();
    if (!repeatEvent || repeatSaving) return;
    setRepeatSaving(true);
    try {
      const eventId = repeatEvent.id;
      await runWithStepUp(
        () => generateEventOccurrences(eventId, repeatForm),
        (created) => {
          toast.success(
            Array.isArray(created) ? `${created.length} draft dates are ready for review.` : 'Draft dates created.'
          );
          setRepeatEvent(null);
          loadEvents();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create the repeating dates.');
    } finally {
      setRepeatSaving(false);
    }
  }

  async function handleCheckIn(eventId: string, regId: string) {
    try {
      await runWithStepUp(
        () => checkInEventRegistration(regId),
        () => {
          toast.success('Checked in.');
          loadRegistrations(eventId);
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not check in.');
    }
  }

  async function handleCancelRegistration(eventId: string, regId: string) {
    try {
      await runWithStepUp(
        () => cancelEventRegistration(regId),
        () => {
          toast.success('Registration cancelled.');
          loadRegistrations(eventId);
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not cancel registration.');
    }
  }

  if (eventsFailed || !events) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="text-[26px] font-bold lg:text-[32px]">Events</h1>
        {eventsFailed ? (
          <LoadError message="Events could not be loaded." onRetry={loadEvents} />
        ) : (
          <p role="status" className="text-[13px] text-brand-gray-500">Loading events…</p>
        )}
      </div>
    );
  }

  const upcoming = events.filter(
    (e) => isUpcoming(e) && !['COMPLETED', 'CANCELED', 'ARCHIVED'].includes(e.status.toUpperCase())
  ).length;

  const statusCounts = Object.entries(STATUS_LABELS).map(([status, name]) => ({
    name,
    value: events.filter((e) => e.status.toUpperCase() === status).length,
  })).filter((d) => d.value > 0);
  const COLORS = ['var(--brand-blue)', '#ff8d28', '#22a45d', '#eb0000', '#34a853', '#888'];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[26px] font-bold lg:text-[32px]">Events</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard title="Total Events" value={String(events.length)} variant="blue" />
        <StatCard title="Upcoming Events" value={String(upcoming)} variant="green" />
        <ActionCard
          href="/ministry/events/create"
          title="Create Event"
          subtitle="Click here to create events"
          icon={
            <span className="flex size-9 items-center justify-center rounded-full bg-[#22a45d]">
              <Plus className="size-5 text-white" />
            </span>
          }
        />
      </div>

      {events.length > 0 && statusCounts.length > 0 && (
        <div className="rounded-[14px] bg-white p-6">
          <p className="text-[16px] font-bold">Event Status Breakdown</p>
          <div className="mt-4 h-[160px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusCounts} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [String(v), 'Events']} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={40} isAnimationActive={false}>
                  {statusCounts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <TableCard
        title="All Events"
        filterOptions={Object.values(STATUS_LABELS)}
        filterAll="All status"
      >
        <table className="w-full min-w-[900px] border-collapse">
          <thead>
            <tr className="text-left text-[13px] text-[#333]">
              {['Event Name', 'Date & Time', 'Location', 'Registrations', 'Status', 'Action'].map((h) => (
                <th key={h} className="py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((e) => {
              const status = e.status.toUpperCase();
              const dateStr = e.eventDate
                ? `${new Date(`${e.eventDate}T00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}${e.eventTime ? ` • ${e.eventTime}` : ''}`
                : '';
              return (
                <tr key={e.id} className="border-t border-[#f2f2f2] text-[12px]">
                  <td className="py-4 font-medium">{e.name}</td>
                  <td className="py-4">{dateStr}</td>
                  <td className="py-4">{e.location}</td>
                  <td className="py-4">
                    <div className="flex items-center gap-2">
                      {e.id && (
                        <button
                          type="button"
                          onClick={() => openRegistrations(e)}
                          className="text-brand-blue hover:underline"
                          aria-label={`View registrations for ${e.name}`}
                          title="View registrations"
                        >
                          <Users className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className={cn('py-4 font-medium', STATUS_COLORS[status])}>{STATUS_LABELS[status] ?? e.status}</td>
                  <td className="py-4">
                    <div className="flex items-center gap-2">
                      {e.id && (
                        <EventActionsMenu event={e} onStatusChange={handleStatusChange} onEdit={openEdit} onView={openDetail} onRepeat={openRepeat} />
                      )}
                      {e.id && (
                        <button
                          type="button"
                          onClick={() => setModal({ type: 'attendance', event: e })}
                          className="text-[11px] text-brand-gray-500 hover:text-brand-blue"
                          title="View and record attendance"
                        >
                          Attendance
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableCard>

      {/* Edit Event Modal */}
      <Dialog.Root open={modal?.type === 'edit'} onOpenChange={(v) => { if (!v) setModal(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[500px] max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
            <div className="flex items-center justify-between mb-5">
              <Dialog.Title className="text-[18px] font-bold">Edit Event</Dialog.Title>
              <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
            </div>
            <div className="flex flex-col gap-4">
              {(['name', 'location', 'eventDate', 'eventTime'] as const).map((field) => (
                <div key={field} className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-medium capitalize">{field.replace(/([A-Z])/g, ' $1')}</label>
                  <input
                    value={String(editForm[field] ?? '')}
                    onChange={(e) => setEditForm((p) => ({ ...p, [field]: e.target.value }))}
                    type={field === 'eventDate' ? 'date' : field === 'eventTime' ? 'time' : 'text'}
                    className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                  />
                </div>
              ))}
              <div className="flex items-center justify-end gap-3 pt-2">
                <Dialog.Close className="text-[13px] text-brand-gray-500 hover:opacity-70">Cancel</Dialog.Close>
                <button type="button" disabled={editSaving} onClick={() => void handleSaveEdit()} className="h-[40px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50">
                  {editSaving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Event Detail Modal */}
      <Dialog.Root open={modal?.type === 'detail'} onOpenChange={(v) => { if (!v) { setModal(null); setDetailEventData(null); } }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[500px] max-h-[80vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
            <div className="flex items-center justify-between mb-5">
              <Dialog.Title className="text-[18px] font-bold">Event Detail</Dialog.Title>
              <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
            </div>
            {detailLoading ? (
              <p className="py-6 text-center text-[13px] text-brand-gray-500">Loading…</p>
            ) : detailEventData ? (
              <div className="grid grid-cols-2 gap-4 text-[13px]">
                {([
                  ['Name', detailEventData.name],
                  ['Type', detailEventData.type],
                  ['Status', STATUS_LABELS[detailEventData.status.toUpperCase()] ?? detailEventData.status],
                  ['Date', detailEventData.eventDate],
                  ['Time', detailEventData.eventTime],
                  ['Location', detailEventData.location],
                  ['Created', detailEventData.createdAt ? new Date(detailEventData.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : undefined],
                ] as [string, string | undefined][]).filter(([, v]) => v).map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-brand-gray-500">{label}</span>
                    <span className="font-medium break-words">{value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-[13px] text-brand-gray-500">No detail available.</p>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Attendance / Registrations Modal */}
      <Dialog.Root open={modal?.type === 'attendance' || modal?.type === 'registrations'} onOpenChange={(v) => { if (!v) setModal(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[560px] max-h-[80vh] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[16px] bg-white data-[state=open]:animate-in data-[state=open]:zoom-in-95 flex flex-col">
            <div className="flex items-start justify-between p-6 pb-4">
              <div>
                <Dialog.Title className="text-[18px] font-bold">
                  {modal?.type === 'attendance' ? 'Attendance' : 'Registrations'}
                </Dialog.Title>
                <p className="text-[12px] text-brand-gray-500 mt-0.5">{modal?.event.name}</p>
              </div>
              <Dialog.Close aria-label="Close">
                <span className="flex size-8 items-center justify-center rounded-full border border-[#ddd]">
                  <X className="size-4" />
                </span>
              </Dialog.Close>
            </div>
            {modal?.type === 'attendance' ? (
              <AttendancePanel eventId={modal.event.id} />
            ) : modal?.type === 'registrations' && (
              <div className="overflow-y-auto px-6 pb-6">
                {modalLoading ? (
                  <p className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
                ) : modalFailed ? (
                  <LoadError message="Registrations could not be loaded." onRetry={() => loadRegistrations(modal.event.id)} />
                ) : modalData.length === 0 ? (
                  <p className="py-8 text-center text-[13px] text-brand-gray-500">No registrations yet.</p>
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
                      {modalData.map((r, i) => (
                        <Fragment key={r.id ?? i}>
                          <tr className="border-t border-[#f2f2f2]">
                            <td className="py-2.5">
                              <button
                                type="button"
                                onClick={() => r.id && handleExpandRegistration(r.id)}
                                aria-expanded={expandedRegId === r.id}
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
                                  onClick={() => void handleCheckIn(modal.event.id, r.id!)}
                                  className="mr-3 text-[11px] font-medium text-brand-blue hover:underline"
                                >
                                  Check in
                                </button>
                              )}
                              {r.id && r.status !== 'CANCELLED' && r.status !== 'CANCELED' && (
                                <button
                                  type="button"
                                  onClick={() => setRegistrationToCancel({ eventId: modal.event.id, regId: r.id! })}
                                  className="text-[11px] font-medium text-[#eb0000] hover:underline"
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                          {expandedRegId === r.id && (
                            <tr className="bg-[#f9fafb]">
                              <td colSpan={4} className="px-2 py-2 text-[11px] text-brand-gray-500">
                                {expandedRegDetail === null
                                  ? 'Loading…'
                                  : `Phone: ${expandedRegDetail.phone || '—'} | Checked in: ${formatTimestamp(expandedRegDetail.checkedInAt)}`}
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={repeatEvent !== null} onOpenChange={(v) => { if (!v) setRepeatEvent(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-6">
            <div className="flex items-start justify-between">
              <div>
                <Dialog.Title className="text-[18px] font-bold">Repeat event</Dialog.Title>
                <Dialog.Description className="mt-0.5 text-[12px] text-brand-gray-500">
                  {repeatEvent?.name}. Each date is created as a draft with its own registration, capacity and reminders. Sending the same request again does not create duplicates.
                </Dialog.Description>
              </div>
              <Dialog.Close aria-label="Close">
                <span className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></span>
              </Dialog.Close>
            </div>
            <form onSubmit={(e) => void handleGenerateOccurrences(e)} className="mt-4 grid gap-3">
              <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
                Frequency
                <select
                  value={repeatForm.frequency}
                  onChange={(e) => setRepeatForm((f) => ({ ...f, frequency: e.target.value as EventRecurrenceFrequency }))}
                  className="h-[40px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px]"
                >
                  {['DAILY', 'WEEKLY', 'MONTHLY'].map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
                Every
                <input type="number" min={1} max={12} required value={repeatForm.interval}
                  onChange={(e) => setRepeatForm((f) => ({ ...f, interval: Number(e.target.value) }))}
                  className="h-[40px] rounded-[8px] border border-[#ddd] px-3 text-[13px]" />
              </label>
              <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
                Total dates, including the original
                <input type="number" min={2} max={52} required value={repeatForm.count}
                  onChange={(e) => setRepeatForm((f) => ({ ...f, count: Number(e.target.value) }))}
                  className="h-[40px] rounded-[8px] border border-[#ddd] px-3 text-[13px]" />
              </label>
              <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
                Time zone
                <input required value={repeatForm.timeZone}
                  onChange={(e) => setRepeatForm((f) => ({ ...f, timeZone: e.target.value }))}
                  className="h-[40px] rounded-[8px] border border-[#ddd] px-3 text-[13px]" />
              </label>
              <button type="submit" disabled={repeatSaving}
                className="h-[40px] rounded-[8px] bg-brand-blue text-[13px] font-medium text-white disabled:opacity-50">
                {repeatSaving ? 'Creating…' : 'Create draft dates'}
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmModal
        open={registrationToCancel !== null}
        onOpenChange={(v) => { if (!v) setRegistrationToCancel(null); }}
        onConfirm={() => {
          const target = registrationToCancel;
          setRegistrationToCancel(null);
          if (target) void handleCancelRegistration(target.eventId, target.regId);
        }}
      />
      {stepUpDialog}
    </div>
  );
}
