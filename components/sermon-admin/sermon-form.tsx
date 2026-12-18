'use client';

import { FormActions } from '@/components/shared/form-actions';
import { Input } from '@/components/ui/input';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { SheetPage } from '@/components/ui/sheet-page';
import { ArrowLeft, Pencil, UploadCloud, CheckCircle2, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useState, useRef } from 'react';
import {
  getTenantSeries,
  getTenantSermonById,
  createTenantSermon,
  updateTenantSermon,
  uploadTenantSermonAsset,
  type SermonPayload,
  type TenantSermon,
} from '@/lib/api/tenant';
import { toast } from 'sonner';
import { LoadingCard } from '@/components/ministry-admin/loading-card';
import { LoadError } from '@/components/shared/load-error';
import { FormAlert } from '@/components/ui/form-alert';
import {
  StepUpMfaDialog,
  isStepUpChallenge,
  type StepUpMfaChallengeResponse,
} from '@/components/shared/step-up-mfa-dialog';
import { useLoad } from '@/lib/api/use-load';
import { uploadFailureMessage, type UploadFailure } from './upload-failure';
import { DraftNotice, useFormDraft } from '@/components/shared/use-form-draft';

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
      <label className="field-label">{label}</label>
      {children}
      {error && <p className="text-[12px] text-destructive">{error}</p>}
    </div>
  );
}

function PencilInput(props: React.ComponentProps<typeof Input>) {
  return (
    <div className="relative">
      <Input {...props} className="h-10 pr-9" />
      <Pencil className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-brand-gray-400" />
    </div>
  );
}

type FileKind = 'audio' | 'video' | 'notes' | 'thumbnail';

const FILE_SLOTS: { kind: FileKind; label: string; accept: string; maxMb: number }[] = [
  { kind: 'audio', label: 'Audio recording', accept: 'audio/mpeg,audio/mp4,audio/wav,audio/x-wav', maxMb: 250 },
  { kind: 'video', label: 'Video recording', accept: 'video/mp4,video/webm', maxMb: 250 },
  { kind: 'notes', label: 'Message notes (PDF)', accept: 'application/pdf', maxMb: 10 },
  { kind: 'thumbnail', label: 'Cover image', accept: 'image/jpeg,image/png', maxMb: 10 },
];

function FileSlot({
  slot,
  file,
  uploading,
  done,
  onFile,
  disabled,
}: {
  slot: (typeof FILE_SLOTS)[number];
  file: File | null;
  uploading: boolean;
  done: boolean;
  onFile: (f: File | null) => void;
  disabled: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="field-label">{slot.label}</span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => ref.current?.click()}
        className="flex flex-1 flex-col items-center justify-center gap-1 rounded-[8px] border border-dashed border-[#cdcdcd] px-3 py-5 text-center transition-colors hover:border-brand-blue disabled:opacity-50"
      >
        {done ? (
          <CheckCircle2 className="size-5 text-[#22a45d]" />
        ) : uploading ? (
          <Loader2 className="size-5 animate-spin text-brand-blue" />
        ) : (
          <UploadCloud className="size-5 text-brand-gray-500" />
        )}
        <p className="text-[11px] text-brand-gray-500">
          {done ? 'Uploaded' : file ? file.name : `Choose file · up to ${slot.maxMb} MB`}
        </p>
      </button>
      <input
        ref={ref}
        type="file"
        accept={slot.accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          if (!f) return;
          if (f.size > slot.maxMb * 1024 * 1024) {
            toast.error(`File exceeds the ${slot.maxMb} MB limit.`);
            return;
          }
          onFile(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}

type Fields = {
  title: string;
  speaker: string;
  date: string;
  description: string;
  seriesId: string;
  visibility: string;
  serviceType: string;
  scriptureReference: string;
};

const SERVICE_TYPES = [
  { value: 'SUNDAY_SERVICE', label: 'Sunday service' },
  { value: 'MIDWEEK_SERVICE', label: 'Midweek service' },
  { value: 'SPECIAL_SERVICE', label: 'Special service' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'OTHER', label: 'Other' },
];

const COPY = {
  add: { title: 'Add sermon', submit: 'Save Sermon' },
  edit: { title: 'Edit Sermon', submit: 'Save Changes' },
} as const;

/** The calendar day of an instant in the viewer's time zone, as a date input expects it. */
function localDay(iso: string | undefined): string {
  const date = new Date(iso ?? '');
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Keeps the stored time of day when the day is unchanged; a newly chosen day is sent as local noon. */
function sermonInstant(day: string, stored: string | undefined): string | undefined {
  if (!day) return undefined;
  if (stored && localDay(stored) === day) return stored;
  return new Date(`${day}T12:00:00`).toISOString();
}

function toFields(sermon: TenantSermon | null): Fields {
  return {
    title: sermon?.title ?? '',
    speaker: sermon?.speakerName ?? '',
    date: localDay(sermon?.sermonDate),
    description: sermon?.description ?? '',
    seriesId: sermon?.seriesId ?? '',
    visibility: sermon?.visibility ?? 'PUBLIC',
    serviceType: sermon?.serviceType ?? 'SUNDAY_SERVICE',
    scriptureReference: sermon?.scriptureReference ?? '',
  };
}

export function SermonForm({
  mode,
  backTo,
  id,
}: {
  mode: 'add' | 'edit';
  backTo?: string;
  id?: string;
}) {
  const router = useRouter();
  const copy = COPY[mode];
  const back = backTo ?? '/sermon-admin/sermons';
  const existing = useLoad(
    useCallback(async (): Promise<TenantSermon | null> => {
      if (mode === 'add') return null;
      if (!id) throw new Error('No sermon was selected.');
      return { ...(await getTenantSermonById(id)), id };
    }, [mode, id])
  );

  return (
    <SheetPage className="w-full max-w-[665px]!" backLink={back} title={copy.title}>
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <div className="text-center">
          <h1 className="text-page-title">{copy.title}</h1>
          <p className="mt-1 text-page-subtitle">Create and update sermon content.</p>
        </div>

        {existing.failed ? (
          <LoadError message="This sermon could not be loaded, so it cannot be edited yet." onRetry={existing.reload} />
        ) : existing.data === undefined ? (
          <LoadingCard label="Loading sermon…" />
        ) : (
          <SermonFields sermon={existing.data} submitLabel={copy.submit} back={back} />
        )}
      </div>
    </SheetPage>
  );
}

function SermonFields({
  sermon,
  submitLabel,
  back,
}: {
  sermon: TenantSermon | null;
  submitLabel: string;
  back: string;
}) {
  const router = useRouter();
  // The sermon as last saved. It is set after the first save of a new sermon, so
  // that retrying a failed upload updates that record instead of adding another.
  const [saved, setSaved] = useState(sermon);
  const [fields, setFields] = useState(() => toFields(sermon));
  const formDraft = useFormDraft(`sermon:${sermon?.id ?? 'new'}`, fields, (value) => setFields((current) => ({ ...current, ...value })));
  const series = useLoad(getTenantSeries);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  // audio and video are mutually exclusive — only one can be set
  const [files, setFiles] = useState<Partial<Record<FileKind, File>>>({});
  const [uploading, setUploading] = useState<Partial<Record<FileKind, boolean>>>({});
  const [uploaded, setUploaded] = useState<Partial<Record<FileKind, boolean>>>({});

  const setFile = (kind: FileKind, f: File | null) => {
    setFiles((prev) => {
      const next = { ...prev };
      if (!f) {
        delete next[kind];
        return next;
      }
      // audio and video are mutually exclusive
      if (kind === 'audio') delete next.video;
      if (kind === 'video') delete next.audio;
      next[kind] = f;
      return next;
    });
    setUploaded((prev) => ({ ...prev, [kind]: false }));
  };

  // Without the saved record's id the files cannot be attached, and saving again
  // would add a second sermon, so the form closes.
  const closeWithoutUpload = () => {
    if (Object.keys(files).length > 0) {
      toast.error('The sermon was saved, but its files were not uploaded. Open it from the list to attach them.');
    } else {
      toast.success('Sermon saved.');
    }
    router.push(back);
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errors: Partial<Record<keyof Fields, string>> = {};
    if (!fields.title.trim()) errors.title = 'Sermon title is required';
    if (!fields.speaker.trim()) errors.speaker = 'Speaker name is required';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSubmitError(null);
    setBusy(true);

    // The update replaces the whole record, so attached files and the campus are sent back.
    const payload: SermonPayload = {
      title: fields.title.trim(),
      speakerName: fields.speaker.trim(),
      sermonDate: sermonInstant(fields.date, saved?.sermonDate),
      description: fields.description || undefined,
      seriesId: fields.seriesId || null,
      visibility: fields.visibility,
      serviceType: fields.serviceType,
      scriptureReference: fields.scriptureReference || undefined,
      campusId: saved?.campusId ?? null,
      mediaObjectKey: saved?.mediaObjectKey ?? null,
      notesObjectKey: saved?.notesObjectKey ?? null,
      thumbnailObjectKey: saved?.thumbnailObjectKey ?? null,
    };

    let sermonId = saved?.id;
    try {
      const result = sermonId
        ? await updateTenantSermon(sermonId, payload)
        : await createTenantSermon(payload);
      if (isStepUpChallenge(result)) {
        setChallenge(result);
        setBusy(false);
        return;
      }
      sermonId ??= result.id;
      formDraft.clear();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save the sermon. Try again.');
      setBusy(false);
      return;
    }

    if (!sermonId) {
      closeWithoutUpload();
      return;
    }

    const record: TenantSermon = {
      ...saved,
      ...payload,
      id: sermonId,
      seriesId: payload.seriesId ?? undefined,
      campusId: payload.campusId ?? undefined,
      mediaObjectKey: payload.mediaObjectKey ?? undefined,
      notesObjectKey: payload.notesObjectKey ?? undefined,
      thumbnailObjectKey: payload.thumbnailObjectKey ?? undefined,
    };
    const failures: UploadFailure[] = [];

    for (const slot of FILE_SLOTS) {
      const file = files[slot.kind];
      if (!file) continue;
      setUploading((prev) => ({ ...prev, [slot.kind]: true }));
      try {
        const { objectKey } = await uploadTenantSermonAsset(sermonId, slot.kind, file);
        const keyField =
          slot.kind === 'notes' ? 'notesObjectKey' : slot.kind === 'thumbnail' ? 'thumbnailObjectKey' : 'mediaObjectKey';
        record[keyField] = objectKey;
        setUploaded((prev) => ({ ...prev, [slot.kind]: true }));
        setFiles((prev) => {
          const next = { ...prev };
          delete next[slot.kind];
          return next;
        });
      } catch (err) {
        failures.push({ label: slot.label, reason: err instanceof Error ? err.message : 'upload failed.' });
      } finally {
        setUploading((prev) => ({ ...prev, [slot.kind]: false }));
      }
    }

    setSaved(record);
    setBusy(false);

    if (failures.length > 0) {
      setSubmitError(uploadFailureMessage(failures));
      return;
    }
    toast.success(sermon ? 'Sermon updated.' : 'Sermon saved.');
    router.push(back);
  };

  return (
    <>
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <DraftNotice pending={formDraft.pending} onRestore={formDraft.restore} onDiscard={formDraft.discard} />
        <Field label={<>Sermon Title *</>} error={fieldErrors.title}>
          <PencilInput
            name="title"
            placeholder="Enter title"
            maxLength={180}
            value={fields.title}
            onChange={(e) => setFields((f) => ({ ...f, title: e.target.value }))}
          />
        </Field>

        <Field label={<>Speaker name *</>} error={fieldErrors.speaker}>
          <PencilInput
            name="speaker"
            placeholder="Enter speaker name"
            maxLength={140}
            value={fields.speaker}
            onChange={(e) => setFields((f) => ({ ...f, speaker: e.target.value }))}
          />
        </Field>

        <Field label="Scripture reference">
          <PencilInput
            name="scriptureReference"
            placeholder="e.g. John 3:16"
            maxLength={120}
            value={fields.scriptureReference}
            onChange={(e) => setFields((f) => ({ ...f, scriptureReference: e.target.value }))}
          />
        </Field>

        <Field label="Sermon date">
          <Input
            name="date"
            type="date"
            className="h-10"
            value={fields.date}
            onChange={(e) => setFields((f) => ({ ...f, date: e.target.value }))}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Audience">
            <NativeSelect
              name="visibility"
              className="h-10"
              value={fields.visibility}
              onChange={(e) => setFields((f) => ({ ...f, visibility: e.target.value }))}
            >
              <NativeSelectOption value="PUBLIC">Everyone (public)</NativeSelectOption>
              <NativeSelectOption value="INTERNAL_ONLY">Signed-in members only</NativeSelectOption>
            </NativeSelect>
          </Field>

          <Field label="Service type">
            <NativeSelect
              name="serviceType"
              className="h-10"
              value={fields.serviceType}
              onChange={(e) => setFields((f) => ({ ...f, serviceType: e.target.value }))}
            >
              {SERVICE_TYPES.map((t) => (
                <NativeSelectOption key={t.value} value={t.value}>
                  {t.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>

        <Field label="Assign series">
          <NativeSelect
            name="series"
            className="h-10"
            value={fields.seriesId}
            disabled={!series.data}
            onChange={(e) => setFields((f) => ({ ...f, seriesId: e.target.value }))}
          >
            <NativeSelectOption value="">No series</NativeSelectOption>
            {series.data?.map((s) => {
              const value = s.id ?? s.seriesId ?? '';
              return (
                <NativeSelectOption key={value} value={value}>
                  {s.title}
                </NativeSelectOption>
              );
            })}
          </NativeSelect>
          {series.failed && (
            <LoadError message="The list of series could not be loaded." onRetry={series.reload} />
          )}
        </Field>

        <Field label="Description / Summary">
          <div className="relative">
            <Textarea
              name="description"
              className="min-h-[110px] pr-9"
              placeholder="Enter brief description"
              maxLength={1000}
              value={fields.description}
              onChange={(e) => setFields((f) => ({ ...f, description: e.target.value }))}
            />
            <Pencil className="pointer-events-none absolute right-3 bottom-3 size-3.5 text-brand-gray-400" />
          </div>
        </Field>

        <p className="text-[12px] text-brand-gray-500">
          Attach a recording below. Choose either audio or video — not both.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {FILE_SLOTS.map((slot) => (
            <FileSlot
              key={slot.kind}
              slot={slot}
              file={files[slot.kind] ?? null}
              uploading={!!uploading[slot.kind]}
              done={!!uploaded[slot.kind]}
              onFile={(f) => setFile(slot.kind, f)}
              disabled={busy}
            />
          ))}
        </div>

        {submitError && <FormAlert variant="error">{submitError}</FormAlert>}

        <FormActions
          label={
            <>
              {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
              {submitLabel}
            </>
          }
          disabled={busy}
          onCancel={() => router.push(back)}
        />
      </form>
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            closeWithoutUpload();
          }}
          onClose={() => setChallenge(null)}
        />
      )}
    </>
  );
}
