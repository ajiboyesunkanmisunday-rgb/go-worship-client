'use client';

import { FormEvent, useState } from 'react';
import { ArrowLeft, Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { FormAlert } from '@/components/ui/form-alert';
import { Input } from '@/components/ui/input';
import { SheetPage } from '@/components/ui/sheet-page';
import { Textarea } from '@/components/ui/textarea';
import { createTenantSeries, updateTenantSeries, type TenantSeries } from '@/lib/api/tenant';

const back = '/sermon-admin/series';

/** URL name for a series; the API expects lowercase words joined by hyphens. */
function slugFrom(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 180)
    .replace(/^-+|-+$/g, '');
  return slug || `series-${Date.now().toString(36)}`;
}

export function SeriesSheet({
  title,
  heading,
  intro,
  children,
}: {
  title: string;
  heading: string;
  intro: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <SheetPage className="w-full max-w-[665px]!" backLink={back} title={title}>
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <div className="text-center">
          <h1 className="text-[24px] font-bold">{heading}</h1>
          <p className="mt-1 text-[13px] text-brand-gray-500">{intro}</p>
        </div>

        {children}
      </div>
    </SheetPage>
  );
}

/** Creates a series, or updates `series` when one is given. */
export function SeriesForm({ series }: { series?: TenantSeries & { id: string } }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get('title') ?? '').trim();
    const description = String(fd.get('description') ?? '');
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (series) {
        await updateTenantSeries(series.id, {
          title,
          description,
          slug: series.slug || slugFrom(title),
          displayOrder: series.displayOrder,
          bannerObjectKey: series.bannerObjectKey,
        });
      } else {
        await createTenantSeries({ title, description, slug: slugFrom(title), displayOrder: 0 });
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save the series. Try again.');
      setSubmitting(false);
      return;
    }
    router.push(back);
  };

  return (
    <>
      {submitError && <FormAlert variant="error">{submitError}</FormAlert>}

      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="series-title" className="text-[13px] font-medium text-[#333]">Series Name&#42;</label>
          <div className="relative">
            <Input
              id="series-title"
              name="title"
              placeholder="Enter series name"
              className="h-[48px] pr-9"
              defaultValue={series?.title}
              maxLength={180}
              required
            />
            <Pencil className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-brand-gray-400" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="series-description" className="text-[13px] font-medium text-[#333]">Description</label>
          <div className="relative">
            <Textarea
              id="series-description"
              name="description"
              className="min-h-[110px] pr-9"
              placeholder="Enter series description"
              defaultValue={series?.description}
              maxLength={500}
            />
            <Pencil className="pointer-events-none absolute right-3 bottom-3 size-3.5 text-brand-gray-400" />
          </div>
        </div>

        <Button size="lg" type="submit" className="mt-1 h-[52px] w-full" disabled={submitting}>
          {submitting ? 'Saving…' : series ? 'Save Changes' : 'Save Series'}
        </Button>
        <Button asChild size="lg" variant="outline" className="h-[52px] w-full">
          <button type="button" onClick={() => router.push(back)}>
            Cancel
          </button>
        </Button>
      </form>
    </>
  );
}
