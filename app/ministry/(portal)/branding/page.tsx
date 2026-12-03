'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Upload, Trash2 } from 'lucide-react';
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
  { category: 'OG_IMAGE', label: 'Landing page image', hint: 'Open Graph preview image' },
  { category: 'LOGO', label: 'Primary logo', hint: 'Main brand logo on light backgrounds' },
  { category: 'PRIMARY_LOGO', label: 'Logo on dark backgrounds', hint: 'Inverted or light logo variant' },
  { category: 'HEADER_LOGO', label: 'Header logo', hint: 'Shown in the top navigation bar' },
  { category: 'FAVICON', label: 'Browser favicon', hint: 'Small icon shown in browser tabs' },
  { category: 'ICON', label: 'App icon', hint: 'Apple touch icon and home screen icon' },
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
  onDelete: (assetId: string) => Promise<void>;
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

  const handleDelete = async () => {
    if (!asset?.id) return;
    setBusy(true);
    try {
      await onDelete(asset.id);
    } finally {
      setBusy(false);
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
            onClick={() => void handleDelete()}
            disabled={busy}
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
          className="flex h-[100px] flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed border-[#ddd] bg-[#fafafa] transition-colors hover:border-brand-blue hover:bg-[#f0f4ff] disabled:opacity-50"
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

export default function MinistryBrandingPage() {
  const [branding, setBranding] = useState<TenantBrandingFull>({});
  const [assets, setAssets] = useState<BrandingAsset[]>([]);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(() => {
    getTenantBranding().then(setBranding).catch(() => {});
    getTenantBrandingAssets().then(setAssets).catch(() => {});
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { id: _id, domain: _d, assets: _a, updatedAt: _u, ...payload } = branding;
      await updateTenantBranding(payload);
      toast.success('Branding updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (category: string, file: File) => {
    try {
      await uploadBrandingAsset(category, file);
      toast.success(`${category} uploaded.`);
      getTenantBrandingAssets().then(setAssets).catch(() => {});
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    try {
      await deleteBrandingAsset(assetId);
      toast.success('Asset removed.');
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const set = (field: keyof TenantBrandingFull) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setBranding((p) => ({ ...p, [field]: e.target.value }));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Organisation Branding</h1>
        <p className="mt-1 text-[14px] text-[#666]">
          Customise the brand identity, colors, and assets shown on your church&apos;s public pages.
        </p>
      </div>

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
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {(
              [
                ['primaryColor', 'Primary color'],
                ['secondaryColor', 'Secondary color'],
                ['accentColor', 'Accent color'],
                ['backgroundColor', 'Background'],
                ['surfaceColor', 'Surface'],
                ['textColor', 'Text'],
                ['mutedTextColor', 'Muted text'],
                ['borderColor', 'Border'],
                ['successColor', 'Success'],
                ['warningColor', 'Warning'],
                ['errorColor', 'Error'],
              ] as [keyof TenantBrandingFull, string][]
            ).map(([field, label]) => (
              <div key={field} className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">{label}</label>
                <div className="flex h-[42px] items-center gap-2 rounded-[8px] border border-[#ddd] px-3">
                  <input
                    type="color"
                    value={String(branding[field] ?? '#000000')}
                    onChange={set(field)}
                    className="size-5 cursor-pointer rounded border-none bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={String(branding[field] ?? '')}
                    onChange={set(field)}
                    className="flex-1 bg-transparent text-[13px] outline-none"
                    placeholder="#000000"
                  />
                </div>
              </div>
            ))}
          </div>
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ASSET_SLOTS.map((slot) => {
            const asset = assets.find(
              (a) => String(a.category ?? '').toUpperCase() === slot.category
            );
            return (
              <AssetSlot
                key={slot.category}
                slot={slot}
                asset={asset}
                onUpload={handleUpload}
                onDelete={handleDeleteAsset}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
