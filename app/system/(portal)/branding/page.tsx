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
  getAccountPublicProfile,
  updateAccountPublicProfile,
  type AccountPublicProfile,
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

const VECTOR_OR_RASTER = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const ASSET_RULES: Record<string, { types: string[]; maxBytes: number }> = {
  LOGO: { types: VECTOR_OR_RASTER, maxBytes: 5 * 1024 * 1024 },
  LOGO_DARK: { types: VECTOR_OR_RASTER, maxBytes: 5 * 1024 * 1024 },
  LOGO_MARK: { types: VECTOR_OR_RASTER, maxBytes: 5 * 1024 * 1024 },
  FAVICON: { types: ['image/png', 'image/x-icon', 'image/vnd.microsoft.icon', 'image/svg+xml'], maxBytes: 1024 * 1024 },
  APPLE_TOUCH_ICON: { types: ['image/png'], maxBytes: 1024 * 1024 },
  OG_IMAGE: { types: PHOTO_TYPES, maxBytes: 10 * 1024 * 1024 },
  LOGIN_BACKGROUND: { types: PHOTO_TYPES, maxBytes: 10 * 1024 * 1024 },
};

function assetProblem(category: string, file: File): string | null {
  const rule = ASSET_RULES[category];
  if (!rule) return 'This image location is not supported.';
  if (!file.size || file.size > rule.maxBytes || !rule.types.includes(file.type)) {
    const label = ASSET_SLOTS.find((slot) => slot.category === category)?.label ?? category;
    return `Choose a supported image for ${label}. Maximum size: ${rule.maxBytes / (1024 * 1024)} MB.`;
  }
  return null;
}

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
      <input ref={ref} type="file" accept={ASSET_RULES[slot.category]?.types.join(',')} className="hidden" onChange={(e) => void handleFile(e)} />
      <div>
        <p className="text-[13px] font-medium text-[#111]">{slot.label}</p>
        <p className="text-[11px] text-[#999]">{slot.hint}</p>
      </div>
    </div>
  );
}

const BRANDING_STATUSES = ['ACTIVE', 'DRAFT', 'INACTIVE', 'ARCHIVED'];
const BRANDING_THEMES = ['LIGHT', 'DARK', 'SYSTEM', 'CUSTOM'];

const BRAND_COLOR_FIELDS: [(typeof BRANDING_TEXT_FIELDS)[number], string][] = [
  ['primaryColor', 'Primary color'],
  ['secondaryColor', 'Secondary color'],
  ['accentColor', 'Accent color'],
  ['backgroundColor', 'Background color'],
  ['surfaceColor', 'Surface color'],
  ['textColor', 'Text color'],
  ['mutedTextColor', 'Muted text color'],
  ['borderColor', 'Border color'],
  ['successColor', 'Success color'],
  ['warningColor', 'Warning color'],
  ['errorColor', 'Error color'],
];

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const INPUT_CLASS =
  'h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue';

function colorPickerValue(value: string | undefined): string {
  const v = value ?? '';
  if (/^#[0-9a-f]{3}$/i.test(v)) return `#${[...v.slice(1)].map((d) => d + d).join('')}`;
  return /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v) ? v.slice(0, 7) : '#000000';
}

function BrandingSection({
  title,
  columns = 'md:grid-cols-2',
  children,
}: {
  title: string;
  columns?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[18px] font-bold">{title}</h2>
      <div className={cn('grid grid-cols-1 gap-5 rounded-[16px] border border-[#eee] bg-white p-6', columns)}>
        {children}
      </div>
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string;
  value: string | undefined;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium">
      {label}
      <input type={type} value={value ?? ''} onChange={onChange} placeholder={placeholder} className={INPUT_CLASS} />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium">
      {label}
      <select value={value} onChange={onChange} className={INPUT_CLASS}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | undefined;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const invalid = !!value && !HEX_COLOR.test(value);
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[13px] font-medium">
        {label}
        <div
          className={cn(
            'mt-1.5 flex h-[42px] items-center gap-2 rounded-[8px] border px-3',
            invalid ? 'border-[#eb0000]' : 'border-[#ddd]'
          )}
        >
          <input
            type="text"
            value={value ?? ''}
            onChange={onChange}
            aria-invalid={invalid}
            className="flex-1 bg-transparent font-mono text-[13px] outline-none"
            placeholder="#2D478F"
          />
        </div>
      </label>
      <input
        type="color"
        aria-label={`Pick ${label.toLowerCase()}`}
        value={colorPickerValue(value)}
        onChange={onChange}
        className="h-7 w-full cursor-pointer rounded-[4px] border border-[#ddd] bg-transparent p-0.5"
      />
      {invalid && <p className="text-[11px] text-[#eb0000]">Use a hex colour such as #2D478F.</p>}
    </div>
  );
}

function socialToText(social: Record<string, string> | undefined): string {
  return Object.entries(social ?? {})
    .map(([name, url]) => `${name}=${url}`)
    .join('\n');
}

function textToSocial(text: string): Record<string, string> {
  const social: Record<string, string> = {};
  for (const row of text.split('\n').filter((line) => line.trim())) {
    const split = row.indexOf('=');
    if (split < 1) throw new Error('Use one Label=https://address social link per line.');
    social[row.slice(0, split).trim()] = row.slice(split + 1).trim();
  }
  return social;
}

function PublicContactDetails({
  onChallenge,
  reloadKey,
}: {
  onChallenge: (challenge: StepUpMfaChallengeResponse) => void;
  reloadKey: number;
}) {
  const [profile, setProfile] = useState<AccountPublicProfile | null>(null);
  const [social, setSocial] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAccountPublicProfile()
      .then((value) => {
        setProfile(value);
        setSocial(socialToText(value.social));
        setLoadFailed(false);
      })
      .catch(() => setLoadFailed(true));
  }, [reloadKey]);

  const patch = (field: keyof AccountPublicProfile) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setProfile((p) => (p ? { ...p, [field]: e.target.value } : p));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const result = await updateAccountPublicProfile({ ...profile, social: textToSocial(social) });
      if (isStepUpChallenge(result)) {
        onChallenge(result);
        return;
      }
      setProfile(result);
      setSocial(socialToText(result.social));
      toast.success('Public contact details saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save public contact details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[18px] font-bold">Public contact details</h2>
      <p className="text-[13px] text-brand-gray-500">
        These details belong to the main account, not a campus. They appear on Contact Us and in the
        website footer independently of the installed template.
      </p>
      {loadFailed && <p role="alert" className="text-[13px] text-[#eb0000]">Public contact details could not be loaded.</p>}
      {!profile && !loadFailed && <p role="status" className="text-[13px] text-[#666]">Loading public contact details…</p>}
      {profile && (
        <form onSubmit={(e) => void save(e)} className="grid grid-cols-1 gap-5 rounded-[16px] border border-[#eee] bg-white p-6 md:grid-cols-2">
          <TextField label="Footer headline" value={profile.headline} onChange={patch('headline')} placeholder="Short tagline shown in the footer" />
          <TextField label="Public email" type="email" value={profile.email} onChange={patch('email')} placeholder="support@example.com" />
          <TextField label="Public phone" type="tel" value={profile.phone} onChange={patch('phone')} />
          <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            Public address
            <textarea
              value={profile.address ?? ''}
              onChange={patch('address')}
              rows={3}
              maxLength={600}
              className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-medium md:col-span-2">
            Account description
            <textarea
              value={profile.description ?? ''}
              onChange={patch('description')}
              rows={3}
              maxLength={1000}
              className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-medium md:col-span-2">
            Social links (Label=https://address, one per line)
            <textarea
              value={social}
              onChange={(e) => setSocial(e.target.value)}
              rows={4}
              maxLength={6700}
              className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
              placeholder={'Facebook=https://facebook.com/example\nInstagram=https://instagram.com/example'}
            />
          </label>
          <label className="flex items-center gap-2 text-[13px] md:col-span-2">
            <input
              type="checkbox"
              checked={profile.enquiriesEnabled}
              onChange={(e) => setProfile((p) => (p ? { ...p, enquiriesEnabled: e.target.checked } : p))}
              className="size-4 rounded border-[#ddd] accent-brand-blue"
            />
            Accept website enquiries in the admin inbox
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="flex h-[42px] items-center rounded-[8px] bg-brand-blue px-6 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save public contact details'}
            </button>
          </div>
        </form>
      )}
    </section>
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
  const [profileReload, setProfileReload] = useState(0);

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
    const problem = assetProblem(category, file);
    if (problem) {
      toast.error(problem);
      return;
    }
    try {
      const result = await uploadSystemBrandingAsset(category, file);
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success(`${ASSET_SLOTS.find((slot) => slot.category === category)?.label ?? 'Image'} uploaded.`);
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

  const set = (field: keyof SystemBrandingFull) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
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

      <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-8">
        <BrandingSection title="Identity">
          <TextField label="Title" value={branding.title} onChange={set('title')} placeholder="e.g. Go Worship" />
          <TextField label="Platform name" value={branding.name} onChange={set('name')} placeholder="e.g. Go Worship" />
          <TextField label="Short name" value={branding.shortName} onChange={set('shortName')} placeholder="e.g. GW" />
          <TextField label="Browser tab title" value={branding.windowTitle} onChange={set('windowTitle')} />
          <TextField label="Tagline" value={branding.tagline} onChange={set('tagline')} placeholder="Short tagline shown in the footer" />
          <TextField label="Support email" type="email" value={branding.supportEmail} onChange={set('supportEmail')} placeholder="support@example.com" />
          <SelectField label="Status" value={branding.status || 'DRAFT'} options={BRANDING_STATUSES} onChange={set('status')} />
          <SelectField label="Theme" value={branding.themeMode || 'LIGHT'} options={BRANDING_THEMES} onChange={set('themeMode')} />
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label className="text-[13px] font-medium" htmlFor="branding-description">Description</label>
            <textarea
              id="branding-description"
              value={branding.description ?? ''}
              onChange={set('description')}
              rows={3}
              className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
            />
          </div>
        </BrandingSection>

        <BrandingSection title="Colors" columns="grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {BRAND_COLOR_FIELDS.map(([field, label]) => (
            <ColorField key={field} label={label} value={branding[field]} onChange={set(field)} />
          ))}
        </BrandingSection>

        <BrandingSection title="Typography">
          <TextField label="Primary font" value={branding.primaryFont} onChange={set('primaryFont')} placeholder="e.g. Inter, Arial, sans-serif" />
          <TextField label="Secondary font" value={branding.secondaryFont} onChange={set('secondaryFont')} placeholder="e.g. Inter, Arial, sans-serif" />
        </BrandingSection>

        <BrandingSection title="Site links">
          <TextField label="Home URL" type="url" value={branding.homeUrl} onChange={set('homeUrl')} placeholder="https://example.com" />
          <TextField label="Support URL" type="url" value={branding.supportUrl} onChange={set('supportUrl')} placeholder="https://support.example.com" />
          <TextField label="Terms URL" type="url" value={branding.termsUrl} onChange={set('termsUrl')} placeholder="https://example.com/terms" />
          <TextField label="Privacy URL" type="url" value={branding.privacyUrl} onChange={set('privacyUrl')} placeholder="https://example.com/privacy" />
          <TextField label="Documentation URL" type="url" value={branding.docsUrl} onChange={set('docsUrl')} placeholder="https://docs.example.com" />
          <TextField label="Social handle" value={branding.twitterHandle} onChange={set('twitterHandle')} placeholder="@example" />
        </BrandingSection>

        <div>
          <button
            type="submit"
            disabled={saving}
            className="flex h-[42px] items-center rounded-[8px] bg-brand-blue px-6 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save branding'}
          </button>
        </div>
      </form>

      <PublicContactDetails onChallenge={setChallenge} reloadKey={profileReload} />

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
          onSuccess={() => { setChallenge(null); reload(); setProfileReload((k) => k + 1); }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}
