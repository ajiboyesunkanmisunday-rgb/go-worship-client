'use client';

import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { useState, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { COLOUR_GROUPS, OTHER_COLOURS } from '@/lib/api/template-design';
import {
  getSystemBranding,
  updateSystemBranding,
  getSystemBrandingAssets,
  uploadSystemBrandingAsset,
  getResolvedSystemSiteTemplate,
  deleteSystemBrandingAsset,
  toBrandingUpdate,
  type SystemBrandingFull,
  type SystemBrandingAsset,
} from '@/lib/api/system';
import { chosenPhotos, templatePhotos } from '@/lib/api/site-photos';
import { useLoad } from '@/lib/api/use-load';
import { BRAND_SLOTS } from '@/lib/brand-asset';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { PublicContactForm } from '@/components/shared/public-contact-form';
import { BrandImages } from '@/components/shared/brand-images';
import { BrandSummary } from '@/components/shared/brand-summary';
import { ColorField } from '@/components/shared/color-field';
import { ContrastWarning } from '@/components/shared/contrast-warning';
import { TextField } from '@/components/shared/text-field';

const BRANDING_STATUSES = ['ACTIVE', 'DRAFT', 'INACTIVE', 'ARCHIVED'];
const BRANDING_THEMES = ['LIGHT', 'DARK', 'SYSTEM', 'CUSTOM'];
const INPUT_CLASS =
  'h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue';

function BrandingSection({
  title,
  hint,
  columns = 'md:grid-cols-2',
  children,
}: {
  title: string;
  hint?: string;
  columns?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-[18px] font-bold">{title}</h2>
        {hint && <p className="mt-1 text-[13px] text-brand-gray-500">{hint}</p>}
      </div>
      <div className={cn('grid grid-cols-1 gap-5 rounded-[16px] border border-[#eee] bg-white p-6', columns)}>
        {children}
      </div>
    </section>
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

export default function SystemBrandingPage() {
  const [branding, setBranding] = useState<SystemBrandingFull>({});
  const [assets, setAssets] = useState<SystemBrandingAsset[]>([]);
  const template = useLoad(getResolvedSystemSiteTemplate);
  const [saved, setSaved] = useState<SystemBrandingFull>({});
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const reload = useCallback(() => {
    getSystemBranding()
      .then((current) => {
        setBranding(current);
        setSaved(current);
        setLoaded(true);
        setLoadFailed(false);
      })
      .catch(() => setLoadFailed(true));
    getSystemBrandingAssets().then(setAssets).catch(() => {});
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await updateSystemBranding(toBrandingUpdate(branding));
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Branding updated.');
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (category: string, file: File) => {
    try {
      const result = await uploadSystemBrandingAsset(category, file);
      if (isStepUpChallenge(result)) { setChallenge(result); return true; }
      toast.success(`${BRAND_SLOTS.find((slot) => slot.category === category)?.label ?? 'Image'} uploaded.`);
      getSystemBrandingAssets().then(setAssets).catch(() => {});
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
      return false;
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
          Manage public-facing brand identity and media assets.
        </p>
      </div>

      {loadFailed && (
        <UnavailableNotice title="Branding could not be loaded">
          Saving is turned off so the current settings are not overwritten. Reload the page to try again.
        </UnavailableNotice>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-[18px] font-bold">Main account public contact details</h2>
        <p className="text-[13px] text-brand-gray-500">
          These details belong to the main account, not a campus. They appear on Contact Us and in the
          website footer independently of the installed template.
        </p>
        <PublicContactForm />
      </section>

      <BrandSummary
        status={saved.status}
        name={saved.name}
        tagline={saved.tagline}
        colours={[
          { label: 'Primary colour', value: saved.primaryColor },
          { label: 'Secondary colour', value: saved.secondaryColor },
          { label: 'Accent colour', value: saved.accentColor },
        ]}
      />

      <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-8">
        <BrandingSection title="Identity">
          <TextField label="Title" value={branding.title} onChange={set('title')} placeholder="e.g. Go Worship" />
          <TextField label="Brand name" value={branding.name} onChange={set('name')} placeholder="e.g. Go Worship" />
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

        {[...COLOUR_GROUPS, OTHER_COLOURS].map((group) => (
          <BrandingSection
            key={group.title}
            title={group.title}
            hint={group.hint}
            columns="grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
          >
            {group.fields.map(({ key, label }) => (
              <ColorField key={key} label={label} value={branding[key]} onChange={set(key)} />
            ))}
            {group.title === 'Landing page colors' && <ContrastWarning brand={branding} />}
          </BrandingSection>
        ))}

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
            disabled={saving || !loaded}
            className="flex h-[42px] items-center rounded-[8px] bg-brand-blue px-6 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save branding'}
          </button>
        </div>
      </form>

      <BrandImages
        scope="platform"
        brandName={saved.name ?? ''}
        assets={assets}
        templatePhoto={templatePhotos(template.data?.content).hero}
        templatePictureChosen={Boolean(chosenPhotos(template.data?.content).hero)}
        onUpload={handleUpload}
        onDelete={handleDeleteAsset}
      />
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
