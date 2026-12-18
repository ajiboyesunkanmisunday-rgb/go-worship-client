'use client';

import { FormActions } from '@/components/shared/form-actions';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { SheetPage } from '@/components/ui/sheet-page';
import { LoadError } from '@/components/shared/load-error';
import {
  StepUpMfaDialog,
  isStepUpChallenge,
  type StepUpMfaChallengeResponse,
} from '@/components/shared/step-up-mfa-dialog';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useState } from 'react';
import {
  createTenantEvent,
  getTenantCampuses,
  getTenantEventRecord,
  updateTenantEvent,
  type EventRecord,
  type EventType,
} from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { NEW_EVENT, draftFromEvent, eventBody, eventDraftErrors, type EventDraft } from '@/lib/event-draft';
import { toast } from 'sonner';
import { ListSkeleton } from '@/components/shared/list-skeleton';
import { DraftNotice, useFormDraft } from '@/components/shared/use-form-draft';

const EVENT_TYPES: Array<[EventType, string]> = [
  ['SERVICE', 'Service'],
  ['GROUP_MEETING', 'Group meeting'],
  ['CONFERENCE', 'Conference'],
  ['TRAINING', 'Training'],
  ['OUTREACH', 'Outreach'],
  ['OTHER', 'Other'],
];

function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="field-label">{label}</span>
      {children}
      {error && <span role="alert" className="text-[12px] text-destructive">{error}</span>}
    </label>
  );
}

function Fields({ event, back }: { event?: EventRecord; back: string }) {
  const router = useRouter();
  const campuses = useLoad(getTenantCampuses);
  const [draft, setDraft] = useState<EventDraft>(() => (event ? draftFromEvent(event) : NEW_EVENT));
  const formDraft = useFormDraft(`event:${event?.id ?? 'new'}`, draft, (value) => setDraft((current) => ({ ...current, ...value })));
  const [errors, setErrors] = useState<ReturnType<typeof eventDraftErrors>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const set = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  // The event's own campus stays selectable while the list is loading or unavailable.
  const campusOptions = campuses.data ?? (event?.campus ? [event.campus] : []);

  const saved = () => {
    formDraft.clear();
    toast.success(event ? 'Event updated' : 'Event created');
    router.push(back);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const found = eventDraftErrors(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const body = eventBody(draft, event?.status ?? 'DRAFT');
      const result = event ? await updateTenantEvent(event.id, body) : await createTenantEvent(body);
      if (isStepUpChallenge(result)) setChallenge(result);
      else saved();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'The event could not be saved.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
        <DraftNotice pending={formDraft.pending} onRestore={formDraft.restore} onDiscard={formDraft.discard} />
        <Field label="Event name*" error={errors.name}>
          <Input className="h-10" maxLength={150} value={draft.name} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Starts*" error={errors.startAt}>
            <Input type="datetime-local" className="h-10" value={draft.startAt} onChange={(e) => set('startAt', e.target.value)} />
          </Field>
          <Field label="Ends" error={errors.endAt}>
            <Input type="datetime-local" className="h-10" value={draft.endAt} onChange={(e) => set('endAt', e.target.value)} />
          </Field>
        </div>
        <Field label="Event type">
          <NativeSelect className="h-10" value={draft.eventType} onChange={(e) => set('eventType', e.target.value as EventType)}>
            {EVENT_TYPES.map(([value, label]) => (
              <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Location*" error={errors.location}>
          <Input className="h-10" maxLength={255} value={draft.location} onChange={(e) => set('location', e.target.value)} />
        </Field>
        <Field label="Campus">
          <NativeSelect className="h-10" value={draft.campusId} onChange={(e) => set('campusId', e.target.value)}>
            <NativeSelectOption value="">Whole church</NativeSelectOption>
            {campusOptions.map((campus) => (
              <NativeSelectOption key={campus.id} value={campus.id}>{campus.name}</NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Capacity (empty for no limit)" error={errors.maxCapacity}>
            <Input type="number" min={1} className="h-10" value={draft.maxCapacity} onChange={(e) => set('maxCapacity', e.target.value)} />
          </Field>
          <Field label="Send reminder (hours before)" error={errors.reminderHours}>
            <Input type="number" min={1} max={720} className="h-10" value={draft.reminderHours} onChange={(e) => set('reminderHours', e.target.value)} />
          </Field>
        </div>
        <Field label="Description">
          <Textarea className="min-h-[110px]" maxLength={500} value={draft.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 field-label">
          <input
            type="checkbox"
            className="size-4"
            checked={draft.registrationRequired}
            onChange={(e) => set('registrationRequired', e.target.checked)}
          />
          Members must register to attend
        </label>

        {submitError && <p role="alert" className="text-[13px] text-destructive">{submitError}</p>}

        <FormActions
          label={submitting ? 'Saving…' : event ? 'Save changes' : 'Create event'}
          disabled={submitting}
          onCancel={() => router.push(back)}
        />
      </form>

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            saved();
          }}
          onClose={() => setChallenge(null)}
          onError={(msg) => {
            setChallenge(null);
            setSubmitError(
              msg?.includes('ILLEGAL_STATE') || msg?.includes('No executor')
                ? 'Events cannot be saved at the moment. Your changes were not saved.'
                : msg ?? 'Verification failed. Please try again.'
            );
          }}
        />
      )}
    </>
  );
}

function ExistingEvent({ eventId, back }: { eventId: string; back: string }) {
  const record = useLoad(useCallback(() => getTenantEventRecord(eventId), [eventId]));

  if (record.failed) return <LoadError message="The event could not be loaded." onRetry={record.reload} />;
  if (!record.data) return <ListSkeleton />;
  return <Fields event={record.data} back={back} />;
}

/** Slide-over that creates an event, or edits one when `eventId` is given. */
export function EventForm({ backPath = '/ministry-admin/events', eventId }: { backPath?: string; eventId?: string }) {
  const router = useRouter();
  const title = eventId ? 'Edit event' : 'Create event';

  return (
    <SheetPage className="w-full max-w-[665px]!" backLink={backPath} title={title}>
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(backPath)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <h1 className="text-page-title text-center">{title}</h1>

        {eventId ? <ExistingEvent eventId={eventId} back={backPath} /> : <Fields back={backPath} />}
      </div>
    </SheetPage>
  );
}
