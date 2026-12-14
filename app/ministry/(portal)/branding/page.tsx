'use client';

import { useState } from 'react';
import { useStepUp } from '@/components/ministry/use-step-up';
import { BrandImages } from '@/components/shared/brand-images';
import { BrandSummary } from '@/components/shared/brand-summary';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { ColorField } from '@/components/shared/color-field';
import { ContrastWarning } from '@/components/shared/contrast-warning';
import { chosenPhotos, templatePhotos } from '@/lib/api/site-photos';
import { TextField } from '@/components/shared/text-field';
import { LoadError } from '@/components/shared/load-error';
import { PublicContactForm } from '@/components/shared/public-contact-form';
import { COLOUR_GROUPS, OTHER_COLOURS } from '@/lib/api/template-design';
import { useLoad } from '@/lib/api/use-load';
import {
  deleteTenantBranding,
  activateTenantBranding,
  getTenantBranding,
  updateTenantBranding,
  getTenantBrandingAssets,
  uploadBrandingAsset,
  deleteBrandingAsset,
  getResolvedSiteTemplate,
  type TenantBrandingFull,
} from '@/lib/api/tenant';
import { toast } from 'sonner';

export default function MinistryBrandingPage() {
  const loaded = useLoad(getTenantBranding);
  const assets = useLoad(getTenantBrandingAssets);
  const template = useLoad(getResolvedSiteTemplate);
  const [edits, setEdits] = useState<TenantBrandingFull>({});
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const change = async (action: () => Promise<unknown>, done: string, failure: string, reload: () => void) => {
    try {
      await runWithStepUp(action, () => {
        toast.success(done);
        reload();
      });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : failure);
      return false;
    }
  };

  const title = (
    <div>
      <h1 className="text-[26px] font-bold lg:text-[32px]">Organisation Branding</h1>
      <p className="mt-1 text-[14px] text-[#666]">
        Customise the brand identity, colors, and assets shown on your church&apos;s public pages.
      </p>
    </div>
  );

  if (!loaded.data) {
    return (
      <div className="flex flex-col gap-8">
        {title}
        {loaded.failed ? (
          <LoadError
            message="Branding could not be loaded, so it cannot be changed right now."
            onRetry={loaded.reload}
          />
        ) : (
          <p role="status" className="text-[13px] text-[#666]">Loading branding…</p>
        )}
      </div>
    );
  }

  const branding: TenantBrandingFull = { ...loaded.data, ...edits };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await change(() => updateTenantBranding(branding), 'Branding updated.', 'Save failed.', loaded.reload);
    setSaving(false);
  };

  const handleUpload = (category: string, file: File) =>
    change(() => uploadBrandingAsset(category, file), 'Image uploaded.', 'Upload failed.', assets.reload);

  const set = (field: keyof TenantBrandingFull) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setEdits((p) => ({ ...p, [field]: e.target.value }));

  return (
    <div className="flex flex-col gap-8">
      {title}

      {/* Public contact details */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Main account public contact details</h2>
        <p className="text-[13px] text-brand-gray-500">
          These details appear on Contact Us and in the website footer independently of the installed template.
        </p>
        <PublicContactForm />
      </section>

      <BrandSummary
        status={loaded.data.status}
        name={loaded.data.name}
        tagline={loaded.data.tagline}
        colours={[
          { label: 'Primary colour', value: loaded.data.primaryColor },
          { label: 'Secondary colour', value: loaded.data.secondaryColor },
          { label: 'Accent colour', value: loaded.data.accentColor },
        ]}
      />

      {/* Identity and colours */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Identity</h2>
        <form onSubmit={(e) => void handleSave(e)} className="rounded-[16px] border border-[#eee] bg-white p-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Brand name</label>
              <input
                value={branding.name ?? ''}
                onChange={set('name')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="e.g. Grace Community Church"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Short name</label>
              <input
                value={branding.shortName ?? ''}
                onChange={set('shortName')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="e.g. GCC"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Tagline</label>
              <input
                value={branding.tagline ?? ''}
                onChange={set('tagline')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Your church's tagline"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Support email</label>
              <input
                type="email"
                value={branding.supportEmail ?? ''}
                onChange={set('supportEmail')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="contact@church.com"
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-[13px] font-medium">Description</label>
              <textarea
                value={branding.description ?? ''}
                onChange={set('description')}
                rows={3}
                className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Describe your church for public pages"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Website URL</label>
              <input
                type="url"
                value={branding.homeUrl ?? ''}
                onChange={set('homeUrl')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="https://church.com"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Support URL</label>
              <input
                type="url"
                value={branding.supportUrl ?? ''}
                onChange={set('supportUrl')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="https://church.com/support"
              />
            </div>
            <TextField label="Title" maxLength={255} value={branding.title} onChange={set('title')} />
            <TextField label="Browser tab title" maxLength={255} value={branding.windowTitle} onChange={set('windowTitle')} />
            <label className="flex flex-col gap-1.5 text-[13px] font-medium">
              Theme
              <select
                value={branding.themeMode ?? ''}
                onChange={set('themeMode')}
                className="h-[42px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] font-normal"
              >
                <option value="" disabled>Not set</option>
                <option value="LIGHT">Light</option>
                <option value="DARK">Dark</option>
                <option value="SYSTEM">Match the device</option>
                <option value="CUSTOM">Custom</option>
              </select>
            </label>
            <TextField label="Social handle" maxLength={255} placeholder="@yourchurch" value={branding.twitterHandle} onChange={set('twitterHandle')} />
            <TextField label="Primary font" maxLength={128} placeholder="e.g. Inter, Arial, sans-serif" value={branding.primaryFont} onChange={set('primaryFont')} />
            <TextField label="Secondary font" maxLength={128} placeholder="e.g. Georgia, serif" value={branding.secondaryFont} onChange={set('secondaryFont')} />
            <TextField label="Terms URL" type="url" maxLength={512} value={branding.termsUrl} onChange={set('termsUrl')} />
            <TextField label="Privacy URL" type="url" maxLength={512} value={branding.privacyUrl} onChange={set('privacyUrl')} />
            <TextField label="Documentation URL" type="url" maxLength={512} value={branding.docsUrl} onChange={set('docsUrl')} />
          </div>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex h-[42px] items-center rounded-[8px] bg-brand-blue px-6 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>

      {/* Brand colors */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Brand colors</h2>
        <form onSubmit={(e) => void handleSave(e)} className="rounded-[16px] border border-[#eee] bg-white p-6">
          {[...COLOUR_GROUPS, OTHER_COLOURS].map((group) => (
            <fieldset key={group.title} className="mb-6 last-of-type:mb-0">
              <legend className="text-[15px] font-semibold">{group.title}</legend>
              <p className="mb-3 mt-1 text-[13px] text-brand-gray-500">{group.hint}</p>
              <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
                {group.fields.map(({ key, label }) => (
                  <ColorField key={key} label={label} value={branding[key]} onChange={set(key)} />
                ))}
              </div>
              {group.title === 'Landing page colors' && <ContrastWarning brand={branding} />}
            </fieldset>
          ))}
          <div className="mt-6 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex h-[42px] items-center rounded-[8px] bg-brand-blue px-6 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
            >
              {saving ? 'Saving…' : 'Save colors'}
            </button>
          </div>
        </form>
      </section>

      {assets.failed ? (
        <LoadError message="Brand assets could not be loaded." onRetry={assets.reload} />
      ) : !assets.data ? (
        <p role="status" className="text-[13px] text-[#666]">Loading brand assets…</p>
      ) : (
        <BrandImages
          scope="church"
          brandName={loaded.data.name ?? ''}
          assets={assets.data}
          templatePhoto={templatePhotos(template.data?.content).hero}
          templatePictureChosen={Boolean(chosenPhotos(template.data?.content).hero)}
          onUpload={handleUpload}
          onDelete={(id) => change(() => deleteBrandingAsset(id), 'Image removed.', 'Delete failed.', assets.reload)}
        />
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Publishing</h2>
        <div className="flex flex-col divide-y divide-[#f0f0f0] rounded-[16px] border border-[#eee] bg-white px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div>
              <p className="text-[14px] font-semibold">Activate branding</p>
              <p className="mt-1 text-[13px] text-brand-gray-500">Use the saved branding on your public pages.</p>
            </div>
            <button
              type="button"
              onClick={() => void change(activateTenantBranding, 'Branding activated.', 'Activation failed.', loaded.reload)}
              className="h-[42px] rounded-[8px] border border-brand-blue px-5 text-[13px] font-medium text-brand-blue hover:bg-brand-blue/10"
            >
              Activate
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div>
              <p className="text-[14px] font-semibold text-destructive">Delete branding</p>
              <p className="mt-1 text-[13px] text-brand-gray-500">
                Remove the branding settings and return to the default appearance.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="h-[42px] rounded-[8px] border border-destructive px-5 text-[13px] font-medium text-destructive hover:bg-destructive/10"
            >
              Delete
            </button>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        description="Delete branding? The public pages return to the default appearance."
        onConfirm={() => {
          setConfirmingDelete(false);
          void change(deleteTenantBranding, 'Branding deleted.', 'Could not delete branding.', loaded.reload)
            .then((done) => done && setEdits({}));
        }}
      />
      {stepUpDialog}
    </div>
  );
}
