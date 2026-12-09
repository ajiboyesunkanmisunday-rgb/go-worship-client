'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Upload, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getSystemBranding,
  updateSystemBranding,
  getSystemBrandingAssets,
  uploadSystemBrandingAsset,
  deleteSystemBrandingAsset,
  getSystemSiteTemplates,
  publishSystemSiteTemplate,
  unpublishSystemSiteTemplate,
  BRANDING_TEXT_FIELDS,
  type SystemBrandingFull,
  type SystemBrandingAsset,
  type SystemBrandingUpdatePayload,
} from '@/lib/api/system';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';

type TemplateRecord = Record<string, unknown> & {
  id?: string;
  templateId?: string;
  templateType?: string;
  status?: string;
  published?: boolean;
};

const PAGE_DEFS = [
  { key: 'terms', templateType: 'TERMS', label: 'Terms and Conditions', description: 'Legal terms governing use of the platform.' },
  { key: 'privacy', templateType: 'PRIVACY', label: 'Privacy Notice', description: 'How personal data is collected and processed.' },
  { key: 'support', templateType: 'SUPPORT', label: 'Support', description: 'Help resources and support contact information.' },
  { key: 'documentation', templateType: 'DOCUMENTATION', label: 'Documentation', description: 'Guides and reference documentation for users.' },
  { key: 'downloads', templateType: 'DOWNLOADS', label: 'Downloads', description: 'Downloadable assets, apps, and materials.' },
];

function isPublished(t: TemplateRecord | undefined): boolean {
  if (!t) return false;
  return !!(t.published || /published/i.test(String(t.status ?? '')));
}

const ASSET_SLOTS = [
  { category: 'OG_IMAGE', label: 'Landing page image', hint: 'Used as the Open Graph preview image' },
  { category: 'LOGIN_BACKGROUND', label: 'Sign-in background', hint: 'Background image shown on the login and sign-in screen' },
  { category: 'LOGO', label: 'Primary logo', hint: 'Main brand logo on light backgrounds' },
  { category: 'LOGO_DARK', label: 'Logo on dark backgrounds', hint: 'Inverted or light logo variant' },
  { category: 'LOGO_MARK', label: 'Logo mark', hint: 'Compact mark or symbol version of the logo' },
  { category: 'FAVICON', label: 'Browser favicon', hint: 'Small icon shown in browser tabs (.ico, .png)' },
  { category: 'APPLE_TOUCH_ICON', label: 'Apple touch icon (PNG)', hint: 'Home screen icon for iOS and Android devices' },
];

function AssetSlot({
  slot,
  asset,
  onUpload,
  onDelete,
}: {
  slot: (typeof ASSET_SLOTS)[number];
  asset?: SystemBrandingAsset;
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
          <img
            src={asset.url}
            alt={slot.label}
            className="max-h-full max-w-full object-contain"
          />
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

export default function SystemBrandingPage() {
  const [branding, setBranding] = useState<SystemBrandingFull>({});
  const [assets, setAssets] = useState<SystemBrandingAsset[]>([]);
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const reload = useCallback(() => {
    getSystemBranding()
      .then(setBranding)
      .catch((err) => {
        const status = (err as { status?: number }).status;
        const msg = err instanceof Error ? err.message : '';
        if (status === 403 || (status !== undefined && status >= 500) || msg.includes('403') || msg.toLowerCase().includes('forbidden')) {
          setBackendUnavailable(true);
        }
      });
    getSystemBrandingAssets().then(setAssets).catch(() => {});
    getSystemSiteTemplates()
      .then((data) => setTemplates(Array.isArray(data) ? (data as TemplateRecord[]) : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const findTemplate = (key: string, type: string): TemplateRecord | undefined =>
    templates.find(
      (t) =>
        String(t.templateType ?? '').toUpperCase() === type ||
        String(t.name ?? '').toLowerCase().includes(key)
    );

  const handleToggle = async (def: (typeof PAGE_DEFS)[number]) => {
    const tpl = findTemplate(def.key, def.templateType);
    if (!tpl) {
      toast.error('Template not found. Create it first via Site Templates.');
      return;
    }
    const tid = String(tpl.id ?? tpl.templateId ?? '');
    if (!tid) return;
    setToggling(def.key);
    try {
      if (isPublished(tpl)) {
        await unpublishSystemSiteTemplate(tid);
        toast.success(`${def.label} hidden from public.`);
      } else {
        await publishSystemSiteTemplate(tid);
        toast.success(`${def.label} published.`);
      }
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setToggling(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = Object.fromEntries(
        BRANDING_TEXT_FIELDS.map((field) => [field, String(branding[field] ?? '').trim() || null]),
      ) as SystemBrandingUpdatePayload;
      payload.status = branding.status ?? 'DRAFT';
      payload.themeMode = branding.themeMode ?? 'LIGHT';
      const result = await updateSystemBranding(payload);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Branding updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (category: string, file: File) => {
    try {
      const result = await uploadSystemBrandingAsset(category, file);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success(`${category} uploaded.`);
      getSystemBrandingAssets().then(setAssets).catch(() => {});
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    try {
      const result = await deleteSystemBrandingAsset(assetId);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Asset removed.');
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const set = (field: keyof SystemBrandingFull) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setBranding((p) => ({ ...p, [field]: e.target.value }));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Platform Branding</h1>
        <p className="mt-1 text-[14px] text-[#666]">
          Manage public-facing brand identity, policy pages, and media assets.
        </p>
      </div>

      {backendUnavailable && (
        <div className="rounded-[12px] border border-[#f5c842]/40 bg-[#fffbeb] px-6 py-4">
          <p className="text-[14px] font-semibold text-[#92650a]">Branding API unavailable</p>
          <p className="mt-1 text-[13px] text-[#92650a]">
            The backend returned an access error for the branding configuration. Changes cannot be
            saved until this is resolved. The form below shows the current local state only.
          </p>
        </div>
      )}

      {/* Policies section */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Policies, support and resources</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {PAGE_DEFS.map((def) => {
            const tpl = findTemplate(def.key, def.templateType);
            const pub = isPublished(tpl);
            const busy = toggling === def.key;

            return (
              <div
                key={def.key}
                className="flex flex-col gap-3 rounded-[12px] border border-[#eee] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[13px] font-semibold leading-snug text-[#111]">{def.label}</p>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={pub}
                    disabled={busy}
                    onClick={() => void handleToggle(def)}
                    className={cn(
                      'relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-none disabled:opacity-50',
                      pub ? 'bg-[#34a853]' : 'bg-[#ddd]'
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
                        pub ? 'translate-x-4' : 'translate-x-0.5'
                      )}
                    />
                  </button>
                </div>

                <p className="text-[12px] leading-relaxed text-[#888]">{def.description}</p>

                <div className="mt-auto flex items-center gap-4">
                  <Link
                    href={`/system/site-pages/edit/${def.key}`}
                    className="text-[12px] font-medium text-brand-blue hover:opacity-70"
                  >
                    Edit content
                  </Link>
                  <a
                    href={`/${def.key}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[12px] font-medium text-[#666] hover:text-brand-blue"
                  >
                    Show page
                  </a>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggle(def)}
                  className={cn(
                    'flex h-[32px] w-full items-center justify-center rounded-[6px] border text-[11px] font-medium transition-colors disabled:opacity-50',
                    pub
                      ? 'border-[#34a853]/30 bg-[#e7f7ee] text-[#34a853] hover:bg-[#d4f1df]'
                      : 'border-[#ddd] bg-[#f9f9f9] text-[#666] hover:bg-[#f0f0f0]'
                  )}
                >
                  {pub ? 'Published · switch off' : 'Turn public · switch on'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Identity & contact form */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Identity and contact</h2>
        <form onSubmit={(e) => void handleSave(e)} className="rounded-[16px] border border-[#eee] bg-white p-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Platform name</label>
              <input
                value={branding.name ?? ''}
                onChange={set('name')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="e.g. Go Worship"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Short name</label>
              <input
                value={branding.shortName ?? ''}
                onChange={set('shortName')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="e.g. GW"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Footer headline</label>
              <input
                value={branding.tagline ?? ''}
                onChange={set('tagline')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Short tagline shown in the footer"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Public email</label>
              <input
                type="email"
                value={branding.supportEmail ?? ''}
                onChange={set('supportEmail')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="support@example.com"
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-[13px] font-medium">Account description</label>
              <textarea
                value={branding.description ?? ''}
                onChange={set('description')}
                rows={3}
                className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Describe the platform for public pages"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Home URL</label>
              <input
                type="url"
                value={branding.homeUrl ?? ''}
                onChange={set('homeUrl')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="https://example.com"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Support URL</label>
              <input
                type="url"
                value={branding.supportUrl ?? ''}
                onChange={set('supportUrl')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="https://support.example.com"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Terms URL</label>
              <input
                type="url"
                value={branding.termsUrl ?? ''}
                onChange={set('termsUrl')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="https://example.com/terms"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Privacy URL</label>
              <input
                type="url"
                value={branding.privacyUrl ?? ''}
                onChange={set('privacyUrl')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="https://example.com/privacy"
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

      {/* Public contact details */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Public contact details</h2>
        <form
          onSubmit={(e) => void handleSave(e)}
          className="rounded-[16px] border border-[#eee] bg-white p-6"
        >
          <p className="mb-5 text-[13px] text-brand-gray-500">
            These details belong to the main account, not a campus. They appear on Contact Us and in the
            website footer independently of the installed template.
          </p>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Footer headline</label>
              <input
                value={branding.tagline ?? ''}
                onChange={set('tagline')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Short tagline shown in the footer"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Public email</label>
              <input
                type="email"
                value={branding.supportEmail ?? ''}
                onChange={set('supportEmail')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="support@example.com"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Public phone</label>
              <input
                type="tel"
                value={branding.phone ?? ''}
                onChange={set('phone')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="+1 (555) 000-0000"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Public address</label>
              <textarea
                value={branding.address ?? ''}
                onChange={set('address')}
                rows={3}
                className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Street, City, State, Country"
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-[13px] font-medium">Account description</label>
              <textarea
                value={branding.description ?? ''}
                onChange={set('description')}
                rows={3}
                className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Describe the platform for public pages"
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-[13px] font-medium">Social links</label>
              <textarea
                value={branding.socialLinks ?? ''}
                onChange={set('socialLinks')}
                rows={4}
                className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                placeholder={'Facebook=https://facebook.com/example\nInstagram=https://instagram.com/example'}
              />
              <p className="text-[11px] text-brand-gray-500">One per line in the format Label=https://address</p>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-2">
            <input
              id="accept-enquiries"
              type="checkbox"
              checked={!!branding.acceptEnquiries}
              onChange={(e) => setBranding((p) => ({ ...p, acceptEnquiries: e.target.checked }))}
              className="size-4 rounded border-[#ddd] accent-brand-blue"
            />
            <label htmlFor="accept-enquiries" className="text-[13px]">
              Accept website enquiries in the admin inbox
            </label>
          </div>
          <div className="mt-5">
            <button
              type="submit"
              disabled={saving}
              className="flex h-[42px] w-full items-center justify-center rounded-[8px] bg-brand-blue text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
            >
              {saving ? 'Saving…' : 'Save public contact details'}
            </button>
          </div>
        </form>
      </section>

      {/* Typography */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Typography</h2>
        <form onSubmit={(e) => void handleSave(e)} className="rounded-[16px] border border-[#eee] bg-white p-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Body font</label>
              <input
                value={branding.primaryFont ?? ''}
                onChange={set('primaryFont')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="e.g. Inter, Arial, sans-serif"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Heading font</label>
              <input
                value={branding.secondaryFont ?? ''}
                onChange={set('secondaryFont')}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="e.g. Inter, Arial, sans-serif"
              />
            </div>
          </div>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex h-[42px] items-center rounded-[8px] bg-brand-blue px-6 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
            >
              {saving ? 'Saving…' : 'Save typography'}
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
              ] as [keyof SystemBrandingFull, string][]
            ).map(([field, label]) => (
              <div key={field} className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">{label}</label>
                <div className="flex h-[42px] items-center gap-2 rounded-[8px] border border-[#ddd] px-3">
                  <input
                    type="color"
                    value={String(branding[field] || '#263C87')}
                    onChange={set(field)}
                    className="size-7 cursor-pointer rounded-[4px] border border-[#ddd] bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={String(branding[field] ?? '')}
                    onChange={set(field)}
                    className="flex-1 bg-transparent font-mono text-[13px] outline-none"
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
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => { setChallenge(null); reload(); }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}
