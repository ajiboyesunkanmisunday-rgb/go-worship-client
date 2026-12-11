'use client';

import { useState } from 'react';
import { useStepUp } from '@/components/ministry/use-step-up';
import { BrandImageSlot } from '@/components/shared/brand-image-slot';
import { TextField } from '@/components/shared/text-field';
import { LoadError } from '@/components/shared/load-error';
import { PublicContactForm } from '@/components/shared/public-contact-form';
import { COLOUR_GROUPS, OTHER_COLOURS } from '@/lib/api/template-design';
import { useLoad } from '@/lib/api/use-load';
import {
  getTenantBranding,
  updateTenantBranding,
  getTenantBrandingAssets,
  uploadBrandingAsset,
  deleteBrandingAsset,
  type TenantBrandingFull,
} from '@/lib/api/tenant';
import { toast } from 'sonner';

const ASSET_SLOTS = [
  { category: 'OG_IMAGE', label: 'Landing page image', hint: 'Photo on your home page. Replaces the one that came with your template' },
  { category: 'LOGIN_BACKGROUND', label: 'Sign-in background', hint: 'Photo on your sign-in page. Replaces the one that came with your template' },
  { category: 'LOGO', label: 'Primary logo', hint: 'Main brand logo on light backgrounds' },
  { category: 'LOGO_DARK', label: 'Logo on dark backgrounds', hint: 'Inverted or light logo variant' },
  { category: 'LOGO_MARK', label: 'Logo mark', hint: 'Compact mark or symbol version of the logo' },
  { category: 'FAVICON', label: 'Browser favicon', hint: 'Small icon shown in browser tabs' },
  { category: 'APPLE_TOUCH_ICON', label: 'Apple touch icon', hint: 'Home screen icon for iOS and Android devices' },
];

export default function MinistryBrandingPage() {
  const loaded = useLoad(getTenantBranding);
  const assets = useLoad(getTenantBrandingAssets);
  const [edits, setEdits] = useState<TenantBrandingFull>({});
  const [saving, setSaving] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const change = async (action: () => Promise<unknown>, done: string, failure: string, reload: () => void) => {
    try {
      await runWithStepUp(action, () => {
        toast.success(done);
        reload();
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : failure);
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

      {/* Identity & contact form */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Identity and contact</h2>
        <form onSubmit={(e) => void handleSave(e)} className="rounded-[16px] border border-[#eee] bg-white p-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Organisation name</label>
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
                  <div key={key} className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-medium">{label}</label>
                    <div className="flex h-[42px] items-center gap-2 rounded-[8px] border border-[#ddd] px-3">
                      <input
                        type="color"
                        aria-label={`Pick ${label.toLowerCase()}`}
                        value={String(branding[key] || '#263C87')}
                        onChange={set(key)}
                        className="size-7 cursor-pointer rounded-[4px] border border-[#ddd] bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        aria-label={label}
                        value={String(branding[key] ?? '')}
                        onChange={set(key)}
                        className="w-full flex-1 bg-transparent font-mono text-[13px] outline-none"
                        placeholder="#000000"
                      />
                    </div>
                  </div>
                ))}
              </div>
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

      {/* Brand assets */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Brand assets</h2>
        {assets.failed ? (
          <LoadError message="Brand assets could not be loaded." onRetry={assets.reload} />
        ) : !assets.data ? (
          <p role="status" className="text-[13px] text-[#666]">Loading brand assets…</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ASSET_SLOTS.map((slot) => (
              <BrandImageSlot
                key={slot.category}
                slot={slot}
                asset={assets.data?.find((a) => String(a.category ?? '').toUpperCase() === slot.category)}
                onUpload={handleUpload}
                onDelete={(id) => change(() => deleteBrandingAsset(id), 'Image removed.', 'Delete failed.', assets.reload)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Public contact details */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Main account public contact details</h2>
        <p className="text-[13px] text-brand-gray-500">
          These details appear on Contact Us and in the website footer independently of the installed template.
        </p>
        <PublicContactForm />
      </section>

      {/* Published website information */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-[18px] font-bold">Policies, support and resources</h2>
          <p className="mt-1 text-[13px] text-brand-gray-500">
            The links behind this portal&apos;s public pages.
          </p>
        </div>
        <div className="rounded-[16px] border border-[#eee] bg-white divide-y divide-[#f5f5f5]">
          {([
            { key: 'termsUrl', label: 'Terms and conditions' },
            { key: 'privacyUrl', label: 'Privacy notice' },
            { key: 'supportUrl', label: 'Support' },
            { key: 'docsUrl', label: 'Documentation' },
            { key: null, label: 'Downloads' },
          ] as { key: keyof TenantBrandingFull | null; label: string }[]).map(({ key, label }) => {
            const url = key ? String(branding[key] ?? '') : '';
            const isPublished = !!url;
            return (
              <div key={label} className="flex items-center justify-between gap-4 px-6 py-4">
                <div className="flex items-center gap-3">
                  {/* Toggle */}
                  <div
                    className={`relative h-5 w-9 rounded-full ${isPublished ? 'bg-brand-blue' : 'bg-[#ddd]'}`}
                  >
                    <span
                      className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${isPublished ? 'translate-x-4' : 'translate-x-0.5'}`}
                    />
                  </div>
                  <span className="text-[14px] font-medium text-[#1a1a1a]">{label}</span>
                  {!isPublished && (
                    <span className="rounded-full bg-[#f5f5f5] px-2 py-0.5 text-[11px] text-brand-gray-500">
                      Not completed
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-[13px] font-medium">
                  {url && (
                    <a href={url} target="_blank" rel="noreferrer" className="text-brand-gray-500 hover:text-brand-blue">
                      View page
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {stepUpDialog}
    </div>
  );
}
