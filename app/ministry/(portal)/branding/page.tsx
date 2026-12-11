'use client';

import { useState, useRef } from 'react';
import { Upload, Trash2 } from 'lucide-react';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import { getAccountPublicProfile, updateAccountPublicProfile, type AccountPublicProfile } from '@/lib/api/system';
import { COLOUR_GROUPS, OTHER_COLOURS } from '@/lib/api/template-design';
import { useLoad } from '@/lib/api/use-load';
import {
  getTenantBranding,
  updateTenantBranding,
  getTenantBrandingAssets,
  uploadBrandingAsset,
  deleteBrandingAsset,
  type TenantBrandingFull,
  type BrandingAsset,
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

function AssetSlot({
  slot,
  asset,
  onUpload,
  onDelete,
}: {
  slot: (typeof ASSET_SLOTS)[number];
  asset?: BrandingAsset;
  onUpload: (category: string, file: File) => Promise<void>;
  onDelete: (assetId: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      await onUpload(slot.category, file);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-[#eee] bg-white p-4">
      {asset?.url ? (
        <div className="relative flex h-[100px] items-center justify-center overflow-hidden rounded-[8px] bg-[#f6f8fc]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset.url} alt={slot.label} className="max-h-full max-w-full object-contain" />
          <button
            type="button"
            onClick={() => onDelete(asset.id)}
            disabled={busy}
            aria-label={`Remove ${slot.label.toLowerCase()}`}
            className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-white/90 shadow hover:bg-red-50 disabled:opacity-50"
            title="Remove asset"
          >
            <Trash2 className="size-3.5 text-[#eb0000]" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={busy}
          className="flex h-[100px] flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed border-[#ddd] bg-[#fafafa] transition-colors hover:border-brand-blue hover:bg-brand-blue/10 disabled:opacity-50"
        >
          <Upload className="size-5 text-[#999]" />
          <span className="text-[12px] text-[#666]">{busy ? 'Uploading…' : 'Click to upload'}</span>
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => void handleFile(e)} />
      <div>
        <p className="text-[13px] font-medium text-[#111]">{slot.label}</p>
        <p className="text-[11px] text-[#999]">{slot.hint}</p>
      </div>
    </div>
  );
}

const CONTACT_FIELDS: { field: 'headline' | 'email' | 'phone' | 'address'; label: string; type: string; placeholder: string }[] = [
  { field: 'headline', label: 'Footer headline', type: 'text', placeholder: 'e.g. Contact Us' },
  { field: 'email', label: 'Public email', type: 'email', placeholder: 'contact@church.com' },
  { field: 'phone', label: 'Public phone', type: 'tel', placeholder: '+1 (202) 652-5329' },
  { field: 'address', label: 'Public address', type: 'text', placeholder: '100 N. Holliday Street, Baltimore, MD 21202' },
];

/** Contact details live in the account's public profile, which is saved separately from branding. */
function PublicContactForm() {
  const profile = useLoad(getAccountPublicProfile);
  const [edits, setEdits] = useState<Partial<AccountPublicProfile>>({});
  const [saving, setSaving] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  if (profile.failed) {
    return (
      <LoadError
        message="Public contact details could not be loaded, so they cannot be changed right now."
        onRetry={profile.reload}
      />
    );
  }
  if (!profile.data) return <p role="status" className="text-[13px] text-[#666]">Loading contact details…</p>;

  const form: AccountPublicProfile = { ...profile.data, ...edits };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await runWithStepUp(
        () => updateAccountPublicProfile(form),
        () => {
          toast.success('Contact details updated.');
          profile.reload();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <form onSubmit={(e) => void handleSave(e)} className="rounded-[16px] border border-[#eee] bg-white p-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {CONTACT_FIELDS.map(({ field, label, type, placeholder }) => (
            <label key={field} className="flex flex-col gap-1.5 text-[13px] font-medium">
              {label}
              <input
                type={type}
                value={form[field] ?? ''}
                onChange={(e) => setEdits((p) => ({ ...p, [field]: e.target.value }))}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] font-normal outline-none focus:border-brand-blue"
                placeholder={placeholder}
              />
            </label>
          ))}
        </div>
        <div className="mt-6">
          <button
            type="submit"
            disabled={saving}
            className="flex h-[42px] items-center rounded-[8px] bg-brand-blue px-6 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
          >
            {saving ? 'Saving…' : 'Save contact details'}
          </button>
        </div>
      </form>
      {stepUpDialog}
    </>
  );
}

export default function MinistryBrandingPage() {
  const loaded = useLoad(getTenantBranding);
  const assets = useLoad(getTenantBrandingAssets);
  const [edits, setEdits] = useState<TenantBrandingFull>({});
  const [saving, setSaving] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<string | null>(null);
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

  const set = (field: keyof TenantBrandingFull) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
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
              <AssetSlot
                key={slot.category}
                slot={slot}
                asset={assets.data?.find((a) => String(a.category ?? '').toUpperCase() === slot.category)}
                onUpload={handleUpload}
                onDelete={setAssetToDelete}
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

      <ConfirmModal
        open={assetToDelete !== null}
        onOpenChange={(open) => { if (!open) setAssetToDelete(null); }}
        onConfirm={() => {
          const id = assetToDelete;
          setAssetToDelete(null);
          if (id) void change(() => deleteBrandingAsset(id), 'Image removed.', 'Delete failed.', assets.reload);
        }}
      />
      {stepUpDialog}
    </div>
  );
}
