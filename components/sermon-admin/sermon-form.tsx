'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { SheetPage } from '@/components/ui/sheet-page';
import { ArrowLeft, Pencil, UploadCloud, CheckCircle2, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useState, useEffect, useRef } from 'react';
import {
  getTenantSeries,
  getTenantSermonById,
  createTenantSermon,
  updateTenantSermon,
  uploadTenantSermonAsset,
} from '@/lib/api/tenant';
import { toast } from 'sonner';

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
      <span className="text-[13px] font-medium text-[#333]">{slot.label}</span>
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

const EMPTY = {
  title: '',
  speaker: '',
  date: '',
  description: '',
  seriesId: '',
  visibility: 'PUBLIC',
  serviceType: 'SUNDAY_SERVICE',
  scriptureReference: '',
};

const COPY = {
  add: { title: 'Add New Sermon', submit: 'Save Sermon' },
  edit: { title: 'Edit Sermon', submit: 'Save Changes' },
  upload: { title: 'Upload Sermon', submit: 'Save & Upload' },
} as const;

export function SermonForm({
  mode,
  backTo,
  id,
}: {
  mode: 'add' | 'edit' | 'upload';
  backTo?: string;
  id?: string;
}) {
  const router = useRouter();
  const isEdit = mode === 'edit';
  const copy = COPY[mode];
  const back = backTo ?? '/sermon-admin/sermons';

  const [fields, setFields] = useState(EMPTY);
  const [formKey, setFormKey] = useState(0);
  const [seriesOpts, setSeriesOpts] = useState<{ value: string; label: string }[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof typeof EMPTY, string>>>({});
  const [busy, setBusy] = useState(false);

  // audio and video are mutually exclusive — only one can be set
  const [files, setFiles] = useState<Partial<Record<FileKind, File>>>({});
  const [uploading, setUploading] = useState<Partial<Record<FileKind, boolean>>>({});
  const [uploaded, setUploaded] = useState<Partial<Record<FileKind, boolean>>>({});

  useEffect(() => {
    getTenantSeries()
      .then((arr) => {
        setSeriesOpts(
          arr
            .map((s) => ({ value: String(s.id ?? s.seriesId ?? ''), label: String(s.title ?? '') }))
            .filter((o) => o.label)
        );
      })
      .catch(() => {});

    if (isEdit && id) {
      getTenantSermonById(id)
        .then((d) => {
          const rawDate = String(d.sermonDate ?? d.createdAt ?? '');
          const date = rawDate ? rawDate.split('T')[0] : '';
          setFields({
            title: String(d.title ?? ''),
            speaker: String(d.speakerName ?? ''),
            date,
            description: String(d.description ?? ''),
            seriesId: String(d.seriesId ?? ''),
            visibility: String(d.visibility ?? 'PUBLIC'),
            serviceType: String(d.serviceType ?? 'SUNDAY_SERVICE'),
            scriptureReference: String(d.scriptureReference ?? ''),
          });
          setFormKey((k) => k + 1);
        })
        .catch(() => {});
    }
  }, [isEdit, id]);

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

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errors: Partial<Record<keyof typeof EMPTY, string>> = {};
    if (!fields.title.trim()) errors.title = 'Sermon title is required';
    if (!fields.speaker.trim()) errors.speaker = 'Speaker name is required';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);

    let sermonId = id;
    try {
      const payload = {
        title: fields.title.trim(),
        speakerName: fields.speaker.trim(),
        sermonDate: fields.date || undefined,
        description: fields.description || undefined,
        seriesId: fields.seriesId || null,
        visibility: fields.visibility,
        serviceType: fields.serviceType,
        scriptureReference: fields.scriptureReference || undefined,
      };

      if (isEdit && id) {
        await updateTenantSermon(id, payload);
      } else {
        const created = await createTenantSermon(payload);
        sermonId = String(created.id ?? '');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save sermon.');
      setBusy(false);
      return;
    }

    // Upload any attached files
    if (sermonId) {
      for (const slot of FILE_SLOTS) {
        const file = files[slot.kind];
        if (!file) continue;
        setUploading((prev) => ({ ...prev, [slot.kind]: true }));
        try {
          await uploadTenantSermonAsset(sermonId!, slot.kind, file);
          setUploaded((prev) => ({ ...prev, [slot.kind]: true }));
        } catch (err) {
          toast.error(`${slot.label} upload failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
          setUploading((prev) => ({ ...prev, [slot.kind]: false }));
        }
      }
    }

    setBusy(false);
    toast.success(isEdit ? 'Sermon updated.' : 'Sermon saved.');
    router.push(back);
  };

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
          <h1 className="text-[24px] font-bold">{copy.title}</h1>
          <p className="mt-1 text-[13px] text-brand-gray-500">Create and update sermon content.</p>
        </div>

        <form key={formKey} className="flex flex-col gap-5" onSubmit={onSubmit}>
          <Field label={<>Sermon Title *</>} error={fieldErrors.title}>
            <PencilInput
              name="title"
              placeholder="Enter title"
              value={fields.title}
              onChange={(e) => setFields((f) => ({ ...f, title: e.target.value }))}
            />
          </Field>

          <Field label={<>Speaker name *</>} error={fieldErrors.speaker}>
            <PencilInput
              name="speaker"
              placeholder="Enter speaker name"
              value={fields.speaker}
              onChange={(e) => setFields((f) => ({ ...f, speaker: e.target.value }))}
            />
          </Field>

          <Field label="Scripture reference">
            <PencilInput
              name="scriptureReference"
              placeholder="e.g. John 3:16"
              value={fields.scriptureReference}
              onChange={(e) => setFields((f) => ({ ...f, scriptureReference: e.target.value }))}
            />
          </Field>

          <Field label="Sermon Date">
            <Input
              name="date"
              type="date"
              className="h-[48px]"
              value={fields.date}
              onChange={(e) => setFields((f) => ({ ...f, date: e.target.value }))}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Audience">
              <NativeSelect
                name="visibility"
                className="h-[48px]"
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
                className="h-[48px]"
                value={fields.serviceType}
                onChange={(e) => setFields((f) => ({ ...f, serviceType: e.target.value }))}
              >
                {['SUNDAY_SERVICE', 'MIDWEEK_SERVICE', 'SPECIAL_SERVICE', 'CONFERENCE', 'OTHER'].map((v) => (
                  <NativeSelectOption key={v} value={v}>
                    {v.replace(/_/g, ' ')}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          </div>

          <Field label="Assign Series">
            <NativeSelect
              name="series"
              className="h-[48px]"
              value={fields.seriesId}
              onChange={(e) => setFields((f) => ({ ...f, seriesId: e.target.value }))}
            >
              <NativeSelectOption value="">No series</NativeSelectOption>
              {seriesOpts.map((o) => (
                <NativeSelectOption key={o.value} value={o.value}>
                  {o.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>

          <Field label="Description / Summary">
            <div className="relative">
              <Textarea
                name="description"
                className="min-h-[110px] pr-9"
                placeholder="Enter brief description"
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

          <Button size="lg" type="submit" disabled={busy} className="mt-1 h-[52px] w-full">
            {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
            {copy.submit}
          </Button>
          <Button asChild size="lg" variant="outline" className="h-[52px] w-full">
            <button type="button" onClick={() => router.push(back)}>
              Cancel
            </button>
          </Button>
        </form>
      </div>
    </SheetPage>
  );
}
