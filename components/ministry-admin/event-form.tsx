'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { SheetPage } from '@/components/ui/sheet-page';
import {
  StepUpMfaDialog,
  isStepUpChallenge,
  type StepUpMfaChallengeResponse,
} from '@/components/shared/step-up-mfa-dialog';
import { ArrowLeft, Pencil, UploadCloud } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { createTenantEvent, type EventType } from '@/lib/api/tenant';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api/client';

function Field({
  label,
  children,
  error,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[13px] font-medium text-[#333]">{label}</label>
      {children}
      {error && <p className="text-[12px] text-destructive">{error}</p>}
    </div>
  );
}

function PencilInput(props: React.ComponentProps<typeof Input>) {
  return (
    <div className="relative">
      <Input {...props} className="h-[48px] pr-9" />
      <Pencil className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-brand-gray-400" />
    </div>
  );
}

/** Create Event slide-over (Figma board 239:15681 — Frame 1321316435). */
export function EventForm({ backPath }: { backPath?: string } = {}) {
  const router = useRouter();
  const back = backPath ?? '/ministry-admin/events';

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errors: Record<string, string> = {};
    if (!fd.get('name')) errors.name = 'Event name is required';
    if (!fd.get('datetime')) errors.datetime = 'Date and time are required';
    if (!fd.get('location')) errors.location = 'Location is required';
    if (!fd.get('registrationRequired')) errors.registrationRequired = 'Please select an option';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSubmitError(null);

    // Build ISO startAt from datetime-local input
    const dtRaw = String(fd.get('datetime') ?? '');
    const startAt = dtRaw ? new Date(dtRaw).toISOString() : undefined;

    const eventTypeRaw = String(fd.get('eventType') ?? '');
    const payload = {
      name: String(fd.get('name') ?? ''),
      ...(eventTypeRaw ? { eventType: eventTypeRaw as EventType } : {}),
      location: String(fd.get('location') ?? ''),
      ...(startAt ? { startAt } : {}),
      registrationRequired: fd.get('registrationRequired') === 'yes',
      description: String(fd.get('description') ?? '') || undefined,
      status: 'DRAFT' as const,
    };

    try {
      setSubmitting(true);
      const data = await createTenantEvent(payload);
      if (isStepUpChallenge(data)) {
        setChallenge(data as StepUpMfaChallengeResponse);
      } else {
        toast.success('Event created');
        router.push(back);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Failed to create event. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink={back}
      title="Create Event"
    >
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <h1 className="text-center text-[24px] font-bold">Create Event</h1>

        <form className="flex flex-col gap-5" onSubmit={onSubmit}>
          {/* Cover image dropzone */}
          <div className="flex flex-col items-center justify-center gap-2 rounded-[8px] border border-[#e5e5e5] bg-[#fafafa] px-6 py-14 text-center">
            <UploadCloud className="size-6 text-brand-gray-500" />
            <p className="text-[12px] text-brand-gray-500">Drag or drop Image</p>
            <p className="text-[12px] text-brand-gray-500">
              Recommended size: 50mb
            </p>
          </div>

          <Field label={<>Event Name&#42;</>} error={fieldErrors.name}>
            <PencilInput name="name" placeholder="Enter event name" />
          </Field>

          <Field label={<>Date &amp; Time&#42;</>} error={fieldErrors.datetime}>
            <Input
              name="datetime"
              type="datetime-local"
              className="h-[48px]"
              placeholder="Set date & time"
            />
          </Field>

          <Field label="Event Type">
            <NativeSelect name="eventType" className="h-[48px]" defaultValue="">
              <NativeSelectOption value="">Select event type</NativeSelectOption>
              <NativeSelectOption value="SERVICE">Service</NativeSelectOption>
              <NativeSelectOption value="GROUP_MEETING">Group Meeting</NativeSelectOption>
              <NativeSelectOption value="CONFERENCE">Conference</NativeSelectOption>
              <NativeSelectOption value="TRAINING">Training</NativeSelectOption>
              <NativeSelectOption value="OUTREACH">Outreach</NativeSelectOption>
              <NativeSelectOption value="OTHER">Other</NativeSelectOption>
            </NativeSelect>
          </Field>

          <Field label={<>Location&#42;</>} error={fieldErrors.location}>
            <PencilInput name="location" placeholder="Add Location" />
          </Field>

          <Field label={<>Does Event Require Registration?&#42;</>} error={fieldErrors.registrationRequired}>
            <NativeSelect name="registrationRequired" className="h-[48px]" defaultValue="">
              <NativeSelectOption value="">Select</NativeSelectOption>
              <NativeSelectOption value="yes">Yes</NativeSelectOption>
              <NativeSelectOption value="no">No</NativeSelectOption>
            </NativeSelect>
          </Field>

          <Field label="Event Description">
            <div className="relative">
              <Textarea
                name="description"
                className="min-h-[110px] pr-9"
                placeholder="Enter brief description"
              />
              <Pencil className="pointer-events-none absolute right-3 bottom-3 size-3.5 text-brand-gray-400" />
            </div>
          </Field>

          {submitError && (
            <p className="text-[13px] text-destructive">{submitError}</p>
          )}

          <Button size="lg" type="submit" className="mt-1 h-[52px] w-full" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create Event'}
          </Button>
          <Button asChild size="lg" variant="outline" className="h-[52px] w-full">
            <button type="button" onClick={() => router.push(back)}>
              Cancel
            </button>
          </Button>
        </form>
      </div>

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            toast.success('Event created');
            router.push(back);
          }}
          onClose={() => setChallenge(null)}
          onError={(msg) => {
            setChallenge(null);
            if (msg?.includes('ILLEGAL_STATE') || msg?.includes('No executor')) {
              setSubmitError('Event creation is not available in the current backend version.');
            } else {
              setSubmitError(msg ?? 'Verification failed. Please try again.');
            }
          }}
        />
      )}
    </SheetPage>
  );
}
