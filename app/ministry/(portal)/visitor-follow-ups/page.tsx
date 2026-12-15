'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import {
  getEventRegistration,
  getVisitorFollowUpOptions,
  getVisitorFollowUps,
  saveVisitorFollowUp,
  type VisitorContactChannel,
  type VisitorFollowUp,
  type VisitorFollowUpOptions,
  type VisitorFollowUpStatus,
} from '@/lib/api/tenant';

const STATUSES: VisitorFollowUpStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const CHANNELS: VisitorContactChannel[] = ['EMAIL', 'SMS', 'BOTH'];
const FIELD = 'h-[40px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] outline-none focus:border-brand-blue';
const LABEL = 'flex flex-col gap-1.5 text-[12px] font-medium text-[#333]';

type FormState = {
  visitorName: string;
  visitorEmail: string;
  visitorPhone: string;
  eventId: string;
  status: VisitorFollowUpStatus;
  preferredChannel: VisitorContactChannel;
  followUpDueAt: string;
  assignedToUserId: string;
  notes: string;
};

const EMPTY: FormState = {
  visitorName: '',
  visitorEmail: '',
  visitorPhone: '',
  eventId: '',
  status: 'PENDING',
  preferredChannel: 'EMAIL',
  followUpDueAt: '',
  assignedToUserId: '',
  notes: '',
};

const formatWhen = (iso?: string) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

/** ISO instant -> value for a datetime-local input, in the viewer's time zone. */
function toLocalInput(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const label = (value: string) => value.replaceAll('_', ' ');

export default function VisitorFollowUpsPage() {
  const [rows, setRows] = useState<VisitorFollowUp[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState('');
  const [dueNow, setDueNow] = useState(false);
  const [options, setOptions] = useState<VisitorFollowUpOptions>({ events: [], staff: [] });
  const [editing, setEditing] = useState<VisitorFollowUp | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);
  const [revision, setRevision] = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    getVisitorFollowUps(page, status, dueNow)
      .then((result) => {
        setRows(result?.content ?? []);
        setTotalPages(result?.totalPages ?? 0);
      })
      .catch((e: unknown) => {
        if (isUnavailableError(e)) setUnavailable(true);
        else setError(e instanceof Error ? e.message : 'Could not load follow-ups.');
      })
      .finally(() => setLoading(false));
  }, [page, status, dueNow]);

  useEffect(() => { load(); }, [load, revision]);

  useEffect(() => {
    getVisitorFollowUpOptions()
      .then((value) => setOptions({ events: value?.events ?? [], staff: value?.staff ?? [] }))
      .catch(() => setOptions({ events: [], staff: [] }));
  }, []);

  // "Plan follow-up" on an event registration opens the form filled in for that person.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const registrationId = query.get('registration');
    if (!registrationId) return;
    getEventRegistration(registrationId)
      .then((person) =>
        setForm({
          ...EMPTY,
          visitorName: person.fullName ?? '',
          visitorEmail: person.email ?? '',
          visitorPhone: person.phone ?? '',
          eventId: query.get('event') ?? '',
        })
      )
      .catch(() => toast.error('Could not load the registration.'));
  }, []);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const startEdit = (row: VisitorFollowUp) => {
    setEditing(row);
    setForm({
      visitorName: row.visitorName,
      visitorEmail: row.visitorEmail ?? '',
      visitorPhone: row.visitorPhone ?? '',
      eventId: row.eventId ?? '',
      status: row.status,
      preferredChannel: row.preferredChannel ?? 'EMAIL',
      followUpDueAt: toLocalInput(row.followUpDueAt),
      assignedToUserId: row.assignedToUserId ?? '',
      notes: row.notes ?? '',
    });
  };

  const reset = () => {
    setEditing(null);
    setForm(EMPTY);
  };

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    let dueAt: string | null = null;
    if (form.followUpDueAt) {
      const due = new Date(form.followUpDueAt);
      if (!Number.isFinite(due.getTime())) {
        toast.error('Enter a valid follow-up date and time.');
        return;
      }
      dueAt = due.toISOString();
    }
    setBusy(true);
    try {
      const result = await saveVisitorFollowUp(
        {
          visitorName: form.visitorName.trim(),
          visitorEmail: form.visitorEmail.trim() || null,
          visitorPhone: form.visitorPhone.trim() || null,
          eventId: form.eventId || null,
          status: form.status,
          preferredChannel: form.preferredChannel,
          followUpDueAt: dueAt,
          assignedToUserId: form.assignedToUserId || null,
          notes: form.notes,
        },
        editing?.id
      );
      if (isStepUpChallenge(result)) {
        setChallenge(result);
        return;
      }
      toast.success('Follow-up saved.');
      reset();
      setRevision((value) => value + 1);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save the follow-up.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500">COMMUNITY & SERVICES</p>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Visitor and member follow-up</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Give every conversation an owner, a next step and a follow-up date.
        </p>
      </div>

      {unavailable && (
        <UnavailableNotice title="Follow-ups are not available yet">
          The platform API running on this server does not include visitor follow-ups, so they cannot be viewed or saved here.
        </UnavailableNotice>
      )}

      {!unavailable && (
        <>
          <form onSubmit={(e) => void handleSave(e)} aria-busy={busy} className="rounded-[14px] bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <SectionHeading>{editing ? 'Update follow-up' : 'Plan a follow-up'}</SectionHeading>
              {editing && (
                <button type="button" onClick={reset} className="rounded-[8px] border border-[#ddd] px-3 py-1.5 text-[12px]">
                  New follow-up
                </button>
              )}
            </div>
            <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              <label className={LABEL}>
                Name
                <input required maxLength={150} value={form.visitorName} onChange={(e) => setField('visitorName', e.target.value)} className={FIELD} />
              </label>
              <label className={LABEL}>
                Email
                <input type="email" maxLength={180} value={form.visitorEmail} onChange={(e) => setField('visitorEmail', e.target.value)} className={FIELD} />
              </label>
              <label className={LABEL}>
                Phone
                <input type="tel" maxLength={30} value={form.visitorPhone} onChange={(e) => setField('visitorPhone', e.target.value)} className={FIELD} />
              </label>
              <label className={LABEL}>
                Follow-up date (your local time)
                <input type="datetime-local" value={form.followUpDueAt} onChange={(e) => setField('followUpDueAt', e.target.value)} className={FIELD} />
              </label>
              <label className={LABEL}>
                Related event
                <select value={form.eventId} onChange={(e) => setField('eventId', e.target.value)} className={FIELD}>
                  <option value="">General follow-up</option>
                  {options.events.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label className={LABEL}>
                Assigned staff
                <select value={form.assignedToUserId} onChange={(e) => setField('assignedToUserId', e.target.value)} className={FIELD}>
                  <option value="">Unassigned</option>
                  {options.staff.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label className={LABEL}>
                Status
                <select value={form.status} onChange={(e) => setField('status', e.target.value as VisitorFollowUpStatus)} className={FIELD}>
                  {STATUSES.map((item) => <option key={item} value={item}>{label(item)}</option>)}
                </select>
              </label>
              <label className={LABEL}>
                Preferred contact method
                <select value={form.preferredChannel} onChange={(e) => setField('preferredChannel', e.target.value as VisitorContactChannel)} className={FIELD}>
                  {CHANNELS.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className={`${LABEL} md:col-span-2`}>
                Private staff notes
                <textarea maxLength={2000} value={form.notes} onChange={(e) => setField('notes', e.target.value)} className="min-h-[96px] rounded-[8px] border border-[#ddd] p-3 text-[13px] outline-none focus:border-brand-blue" />
              </label>
              <div className="md:col-span-2">
                <button type="submit" className="h-[40px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50">
                  {busy ? 'Saving…' : 'Save follow-up'}
                </button>
                <p className="mt-2 text-[12px] text-brand-gray-500">
                  This schedules a staff task. It does not email or text the visitor.
                </p>
              </div>
            </fieldset>
          </form>

          <section className="rounded-[14px] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <SectionHeading>Care worklist</SectionHeading>
              <div className="flex flex-wrap items-end gap-3">
                <label className={LABEL}>
                  Status
                  <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} className={FIELD}>
                    <option value="">All statuses</option>
                    {STATUSES.map((item) => <option key={item} value={item}>{label(item)}</option>)}
                  </select>
                </label>
                <label className="flex h-[40px] items-center gap-2 text-[13px]">
                  <input type="checkbox" checked={dueNow} onChange={(e) => { setDueNow(e.target.checked); setPage(0); }} />
                  Due now
                </label>
              </div>
            </div>

            {error && <p role="alert" className="mb-3 text-[13px] text-[#e53e3e]">{error}</p>}
            {loading ? (
              <p className="py-8 text-center text-[13px] text-brand-gray-400">Loading…</p>
            ) : rows.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-brand-gray-500">No follow-ups match these filters.</p>
            ) : (
              <div className="relative overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#eee] text-[12px] text-brand-gray-500">
                      <th className="py-2 pr-3 font-medium">Person</th>
                      <th className="py-2 pr-3 font-medium">Event</th>
                      <th className="py-2 pr-3 font-medium">Next step</th>
                      <th className="py-2 pr-3 font-medium">Owner</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 font-medium"><span className="sr-only">Action</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id} className="border-b border-[#f3f3f3]">
                        <td className="py-3 pr-3">
                          <span className="block font-medium">{row.visitorName}</span>
                          <span className="block text-[12px] text-brand-gray-500">{row.visitorEmail || row.visitorPhone || ''}</span>
                        </td>
                        <td className="py-3 pr-3">{row.eventTitle || 'General'}</td>
                        <td className="py-3 pr-3">{formatWhen(row.followUpDueAt)}</td>
                        <td className="py-3 pr-3">{row.assignedToName || 'Unassigned'}</td>
                        <td className="py-3 pr-3">{label(row.status)}</td>
                        <td className="py-3">
                          <button type="button" onClick={() => startEdit(row)} className="font-medium text-brand-blue">
                            Review / update
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-end gap-3 text-[13px]">
                <button type="button" disabled={page === 0} onClick={() => setPage((value) => value - 1)} className="rounded-[8px] border border-[#ddd] px-3 py-1.5 disabled:opacity-50">
                  Previous
                </button>
                <span>Page {page + 1} of {totalPages}</span>
                <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-[8px] border border-[#ddd] px-3 py-1.5 disabled:opacity-50">
                  Next
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            reset();
            setRevision((value) => value + 1);
            toast.success('Follow-up saved.');
          }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}
