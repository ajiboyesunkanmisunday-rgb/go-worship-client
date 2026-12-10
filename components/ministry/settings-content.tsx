'use client';

import { cn } from '@/lib/utils';
import * as Dialog from '@radix-ui/react-dialog';
import { TwoFactorModal } from '@/components/ministry/two-factor-modal';
import { PencilLine, Upload, Trash2, CheckCircle2, Loader2, Plus, X } from 'lucide-react';
import { Fragment, useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  getTenantBranding,
  updateTenantBranding,
  activateTenantBranding,
  deleteTenantBranding,
  getTenantBrandingAssets,
  uploadBrandingAsset,
  deleteBrandingAsset,
  getTenantSubscription,
  getTenantInvoices,
  getTenantInvoice,
  getTenantNotificationSettings,
  updateTenantNotificationSettings,
  getTenantSecuritySettings,
  updateTenantSecuritySettings,
  getTenantCampuses,
  createTenantCampus,
  updateTenantCampus,
  deleteTenantCampus,
  getTenantBillingPayments,
  checkoutTenantInvoice,
  generateTenantInvoiceDocument,
  getTenantBillingPaymentReceipt,
  getTenantSecurityPosture,
  getTenantOrganization,
  updateTenantOrganization,
  getTenantSubscriptionLifecycle,
  getTenantSubscriptionPlans,
  tenantSubscriptionCheckout,
  getTenantMerchantAccount,
  startTenantMerchantAccountOnboarding,
  submitTenantMerchantAccount,
  getTenantOrganizationReadiness,
  getTenantNotificationMessages,
  getTenantNotificationMessage,
  submitPaymentToken,
  getSharedAuthCapabilities,
  getSharedLookups,
  getSharedLookupRoles,
  type NotificationMessage,
  type TenantBranding,
  type TenantInvoice,
  type TenantNotificationSettings,
  type GeneratedDocument,
  type TenantSecuritySettings,
  type TenantOrganization,
  type TenantOrganizationUpdatePayload,
  type SubscriptionLifecycle,
} from '@/lib/api/tenant';
import { getProfile, updateProfile } from '@/lib/api/auth';
import type { CheckoutSessionResponse } from '@/lib/api/checkout';
import { ApiError } from '@/lib/api/client';
import { useLoad } from '@/lib/api/use-load';
import { CustomDomainPanel } from '@/components/ministry/custom-domain-panel';
import { offerDocument } from '@/components/ministry/offer-document';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import { toast } from 'sonner';

const TABS = [
  'Profile',
  'Organization',
  'Church branding',
  'Payment & Billing',
  'Notifications',
  'Subscription',
  'Security',
  'Campuses',
  'Custom Domain',
];

function Field({
  label,
  value,
  action = 'Edit',
  onSave,
}: {
  label: string;
  value: string;
  action?: string;
  onSave?: (newValue: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const startEditing = () => {
    setDraft(value);
    setEditing(true);
  };

  const handleSave = async () => {
    if (!onSave) return;
    setSaving(true);
    try {
      await onSave(draft);
      setEditing(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : `Failed to save ${label.toLowerCase()}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#f0f0f0] py-4 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-[12px] text-brand-gray-500">{label}</p>
        {editing ? (
          <input
            autoFocus
            aria-label={label}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
              if (e.key === 'Escape') setEditing(false);
            }}
            className="mt-1 w-full max-w-[320px] rounded-[6px] border border-brand-blue px-2 py-1 text-[14px] font-medium outline-none"
          />
        ) : (
          <p className="mt-1 text-[14px] font-medium">{value || '—'}</p>
        )}
      </div>
      {onSave && (
        <button
          type="button"
          onClick={editing ? handleSave : startEditing}
          disabled={saving}
          className={cn(
            'flex items-center gap-1 rounded-[7px] px-3 py-1.5 text-[13px] font-medium text-white transition-colors',
            editing ? 'bg-brand-blue' : 'bg-brand-gray-300 hover:bg-brand-gray-400',
            saving && 'opacity-60'
          )}
        >
          {saving ? <Loader2 className="size-3.5 animate-spin" /> : <PencilLine className="size-3.5" />}
          {editing ? 'Save' : action}
        </button>
      )}
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#f0f0f0] py-4 last:border-0">
      <p className="text-[14px] font-medium">{label}</p>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={onChange}
        className={cn(
          'flex h-6 w-11 items-center rounded-full p-0.5 transition-colors',
          on ? 'bg-[#22a45d]' : 'bg-brand-gray-300'
        )}
      >
        <span
          className={cn(
            'size-5 rounded-full bg-white transition-transform',
            on && 'translate-x-5'
          )}
        />
      </button>
    </div>
  );
}

function TabLoading() {
  return (
    <div role="status" aria-label="Loading" className="flex items-center justify-center py-16">
      <Loader2 className="size-6 animate-spin text-brand-blue" />
    </div>
  );
}

function SecurityTab() {
  const [twoFactor, setTwoFactor] = useState(false);
  const security = useLoad(getTenantSecuritySettings);
  const [edits, setEdits] = useState<Partial<TenantSecuritySettings>>({});
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const [posture, setPosture] = useState<Record<string, unknown> | null>(null);
  const [authCapabilities, setAuthCapabilities] = useState<Record<string, unknown> | null>(null);
  const [lookups, setLookups] = useState<Record<string, unknown> | null>(null);
  const [lookupRoles, setLookupRoles] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getTenantSecurityPosture().then(setPosture).catch(() => {});
    getSharedAuthCapabilities().then((r) => setAuthCapabilities(r as Record<string, unknown>)).catch(() => {});
    getSharedLookups().then((r) => setLookups(r as Record<string, unknown>)).catch(() => {});
    getSharedLookupRoles().then((r) => setLookupRoles(r as Record<string, unknown>)).catch(() => {});
  }, []);

  const settings = security.data ? { ...security.data, ...edits } : null;

  const toggle = (key: 'mfaRequired' | 'notifyAdminOnHighRiskLogin') => {
    setEdits((prev) => ({ ...prev, [key]: !settings?.[key] }));
  };

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await runWithStepUp(
        () => updateTenantSecuritySettings(settings),
        () => {
          toast.success('Security settings saved');
          setEdits({});
          security.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save security settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-[14px] bg-white p-6">
      <Field label="Password" value="****************" />

      <div className="flex items-center justify-between gap-4 border-b border-[#f0f0f0] py-4">
        <div>
          <p className="text-[14px] font-medium">Two-Factor Authentication</p>
          <p className="text-[12px] text-brand-gray-500">
            Add an extra layer of security to your account
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTwoFactor(true)}
          className="h-9 rounded-[8px] border-[0.5px] border-brand-blue bg-brand-blue/10 px-4 text-[12px] font-medium text-brand-blue transition-colors hover:bg-[#dbe7ff]"
        >
          Set up
        </button>
      </div>

      {security.failed ? (
        <LoadError message="Security settings could not be loaded." onRetry={security.reload} className="my-4" />
      ) : !settings ? (
        <TabLoading />
      ) : (
        <>
          <Toggle
            label="Require MFA for all members"
            on={settings.mfaRequired ?? false}
            onChange={() => toggle('mfaRequired')}
          />
          <Toggle
            label="Login alerts"
            on={settings.notifyAdminOnHighRiskLogin ?? false}
            onChange={() => toggle('notifyAdminOnHighRiskLogin')}
          />
          <div className="mt-4 flex justify-end">
            <Button size="sm" onClick={save} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
              Save
            </Button>
          </div>
        </>
      )}
      {stepUpDialog}

      <TwoFactorModal open={twoFactor} onOpenChange={setTwoFactor} onEnrolled={() => { setTwoFactor(false); }} />

      {authCapabilities && Object.keys(authCapabilities).length > 0 && (
        <div className="mt-5 rounded-[12px] border border-[#f0f0f0] p-4">
          <p className="mb-3 text-[13px] font-semibold">Auth Capabilities</p>
          <div className="grid grid-cols-2 gap-2 text-[12px]">
            {Object.entries(authCapabilities)
              .filter(([, v]) => v != null && typeof v !== 'object')
              .map(([k, v]) => (
                <div key={k} className="flex items-center justify-between rounded-[8px] bg-[#f6f8fc] px-3 py-1.5">
                  <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                  <span className="font-medium">{String(v)}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {(lookups || lookupRoles) && (
        <div className="mt-5 rounded-[12px] border border-[#f0f0f0] p-4">
          <p className="mb-3 text-[13px] font-semibold">System Lookups</p>
          {lookups && Object.keys(lookups).length > 0 && (
            <div className="mb-3">
              <p className="text-[11px] font-medium text-brand-gray-500 mb-2">Lookups</p>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                {Object.entries(lookups)
                  .filter(([, v]) => v != null && !Array.isArray(v) && typeof v !== 'object')
                  .slice(0, 6)
                  .map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between rounded-[8px] bg-[#f6f8fc] px-3 py-1.5">
                      <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="font-medium">{String(v)}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}
          {lookupRoles && Object.keys(lookupRoles).length > 0 && (
            <div>
              <p className="text-[11px] font-medium text-brand-gray-500 mb-2">Lookup Roles</p>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                {Object.entries(lookupRoles)
                  .filter(([, v]) => v != null && !Array.isArray(v) && typeof v !== 'object')
                  .slice(0, 6)
                  .map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between rounded-[8px] bg-[#f6f8fc] px-3 py-1.5">
                      <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="font-medium">{String(v)}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {posture && Object.keys(posture).length > 0 && (
        <div className="mt-5 rounded-[12px] border border-[#f0f0f0] p-4">
          <p className="mb-3 text-[13px] font-semibold">Security Posture</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-[12px]">
            {Object.entries(posture).map(([k, v]) => {
              if (v === null || v === undefined || typeof v === 'object') return null;
              const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
              const isGood = v === true || String(v).toLowerCase() === 'good' || String(v).toLowerCase() === 'pass';
              return (
                <div key={k} className="flex flex-col gap-0.5 rounded-[8px] border border-[#f0f0f0] p-3">
                  <span className="text-[10px] text-brand-gray-500 uppercase tracking-wide">{label}</span>
                  <span className={cn('font-medium', isGood ? 'text-[#34a853]' : 'text-[#eb0000]')}>{String(v)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- Church Branding Tab ---- */

const loadBrandingWithAssets = () => Promise.all([getTenantBranding(), getTenantBrandingAssets()]);

function BrandingTab() {
  const loaded = useLoad(loadBrandingWithAssets);
  const [edits, setEdits] = useState<TenantBranding>({});
  const [saving, setSaving] = useState(false);
  const [activating, setActivating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ assetId?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadCategory, setUploadCategory] = useState('LOGO');
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const change = async (action: () => Promise<unknown>, done: string, failure: string) => {
    try {
      await runWithStepUp(action, () => {
        toast.success(done);
        loaded.reload();
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : failure);
    }
  };

  if (loaded.failed) {
    return (
      <LoadError
        message="Church branding could not be loaded, so it cannot be changed right now."
        onRetry={loaded.reload}
      />
    );
  }
  if (!loaded.data) return <TabLoading />;

  const [branding, assets] = loaded.data;
  const data: TenantBranding = { ...branding, ...edits };

  const handleSave = async () => {
    setSaving(true);
    await change(() => updateTenantBranding(data), 'Branding saved', 'Save failed');
    setSaving(false);
  };

  const handleActivate = async () => {
    setActivating(true);
    await change(activateTenantBranding, 'Branding activated', 'Activation failed');
    setActivating(false);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await change(() => uploadBrandingAsset(uploadCategory, file), 'Asset uploaded', 'Upload failed');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleConfirmedDelete = async () => {
    const target = pendingDelete;
    setPendingDelete(null);
    if (!target) return;
    const { assetId } = target;
    if (assetId) {
      await change(() => deleteBrandingAsset(assetId), 'Asset removed', 'Could not remove the asset.');
      return;
    }
    setDeleting(true);
    await change(
      async () => {
        const result = await deleteTenantBranding();
        setEdits({});
        return result;
      },
      'Branding deleted.',
      'Could not delete branding.'
    );
    setDeleting(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Identity */}
      <div className="rounded-[14px] bg-white p-6">
        <h3 className="mb-4 text-[15px] font-semibold">Church Identity</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { key: 'name', label: 'Church Name' },
            { key: 'tagline', label: 'Tagline' },
            { key: 'primaryFont', label: 'Font Family' },
            { key: 'description', label: 'Description' },
          ].map(({ key, label }) => (
            <div key={key} className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-brand-gray-500">{label}</label>
              <Input
                value={(data[key as keyof TenantBranding] as string) ?? ''}
                onChange={(e) => setEdits((d) => ({ ...d, [key]: e.target.value }))}
                className="h-[44px]"
                placeholder={label}
                aria-label={label}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Colors */}
      <div className="rounded-[14px] bg-white p-6">
        <h3 className="mb-4 text-[15px] font-semibold">Brand Colors</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { key: 'primaryColor', label: 'Primary' },
            { key: 'secondaryColor', label: 'Secondary' },
            { key: 'accentColor', label: 'Accent' },
          ].map(({ key, label }) => (
            <div key={key} className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-brand-gray-500">{label}</label>
              <div className="flex h-[44px] items-center gap-3 rounded-[8px] border border-[#e2e2e2] bg-white px-3">
                <input
                  type="color"
                  value={(data[key as keyof TenantBranding] as string) || '#243f84'}
                  onChange={(e) => setEdits((d) => ({ ...d, [key]: e.target.value }))}
                  aria-label={`${label} colour`}
                  className="size-6 cursor-pointer rounded border-0 p-0"
                />
                <span className="text-[13px] font-mono">
                  {(data[key as keyof TenantBranding] as string) || '#243f84'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Assets */}
      <div className="rounded-[14px] bg-white p-6">
        <h3 className="mb-4 text-[15px] font-semibold">Brand Assets</h3>
        {assets.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-4">
            {assets.map((a) => (
              <div key={a.id} className="relative flex flex-col items-center gap-1 rounded-[8px] border border-[#f2f2f2] p-3">
                {a.contentType.startsWith('image/') ? (
                  <img src={a.url} alt={a.category} className="h-16 w-16 rounded-[4px] object-contain" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-[4px] bg-[#f2f2f2]">
                    <span className="text-[10px] text-brand-gray-500">{a.category}</span>
                  </div>
                )}
                <span className="text-[11px] text-brand-gray-500">{a.category}</span>
                <button
                  type="button"
                  onClick={() => setPendingDelete({ assetId: a.id })}
                  aria-label={`Remove ${a.category} asset`}
                  className="absolute right-1 top-1 rounded-full p-0.5 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-brand-gray-500">Category</label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="h-[44px] rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-brand-blue"
            >
              {['LOGO', 'FAVICON', 'BANNER', 'BACKGROUND'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-[44px] gap-2"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="size-4" />
            Upload Asset
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUpload}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-4 border-t border-[#f0f0f0] pt-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#1a1a1a]">Save changes</p>
            <p className="mt-0.5 text-[12px] text-brand-gray-500">Save your branding colours and upload settings.</p>
          </div>
          <Button onClick={handleSave} disabled={saving} className="shrink-0 gap-2">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
            Save Branding
          </Button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#1a1a1a]">Activate branding</p>
            <p className="mt-0.5 text-[12px] text-brand-gray-500">Apply your current branding as the live site appearance.</p>
          </div>
          <Button variant="outline" onClick={handleActivate} disabled={activating} className="shrink-0">
            {activating ? 'Activating…' : 'Activate Branding'}
          </Button>
        </div>

        <div className="flex flex-col gap-3 rounded-[10px] border border-[#fde8e8] bg-[#fff8f8] p-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#eb0000]">Delete branding</p>
            <p className="mt-0.5 text-[12px] text-[#c0392b]">Remove all branding configuration and revert to the default appearance.</p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            className="shrink-0"
            disabled={deleting}
            onClick={() => setPendingDelete({})}
          >
            {deleting ? 'Deleting…' : 'Delete Branding'}
          </Button>
        </div>
      </div>
      <ConfirmModal
        open={pendingDelete !== null}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        onConfirm={() => void handleConfirmedDelete()}
      />
      {stepUpDialog}
    </div>
  );
}

function OrganizationTab() {
  const organization = useLoad(getTenantOrganization);
  const [edits, setEdits] = useState<TenantOrganization>({});
  const [saving, setSaving] = useState(false);
  const [readiness, setReadiness] = useState<Record<string, unknown> | null>(null);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  useEffect(() => {
    getTenantOrganizationReadiness().then((r) => setReadiness(r as Record<string, unknown>)).catch(() => {});
  }, []);

  if (organization.failed) {
    return (
      <LoadError
        message="Organization details could not be loaded, so they cannot be changed right now."
        onRetry={organization.reload}
      />
    );
  }
  if (!organization.data) return <TabLoading />;

  const org: TenantOrganization = { ...organization.data, ...edits };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: TenantOrganizationUpdatePayload = {
        name: org.name,
        shortName: org.shortName,
        legalName: org.legalName,
        billingEmail: org.billingEmail,
        countryCode: org.countryCode,
        currency: org.currency,
        subDomain: org.subDomain,
      };
      await runWithStepUp(
        () => updateTenantOrganization(payload),
        () => {
          toast.success('Organization saved');
          organization.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save organization');
    } finally {
      setSaving(false);
    }
  };

  const fields: { key: keyof TenantOrganization; label: string; placeholder?: string }[] = [
    { key: 'name', label: 'Organization Name', placeholder: 'Grace Community Church' },
    { key: 'shortName', label: 'Short Name', placeholder: 'GCC' },
    { key: 'legalName', label: 'Legal Name', placeholder: 'Grace Community Church Inc.' },
    { key: 'billingEmail', label: 'Billing Email', placeholder: 'billing@church.org' },
    { key: 'countryCode', label: 'Country Code', placeholder: 'US' },
    { key: 'currency', label: 'Currency', placeholder: 'USD' },
    { key: 'subDomain', label: 'Subdomain', placeholder: 'grace' },
  ];

  return (
    <div className="rounded-[14px] bg-white p-6">
      <h3 className="mb-4 text-[15px] font-semibold">Organization Details</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ key, label, placeholder }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-brand-gray-500">{label}</label>
            <Input
              aria-label={label}
              value={(org[key] as string) ?? ''}
              onChange={(e) => setEdits((o) => ({ ...o, [key]: e.target.value }))}
              className="h-[44px]"
              placeholder={placeholder}
            />
          </div>
        ))}
        {org.slug && (
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-brand-gray-500">Slug</label>
            <div className="flex h-[44px] items-center rounded-[8px] border border-[#e2e2e2] px-3 text-[13px] text-brand-gray-500">{org.slug}</div>
          </div>
        )}
        {org.status && (
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-brand-gray-500">Status</label>
            <div className="flex h-[44px] items-center rounded-[8px] border border-[#e2e2e2] px-3 text-[13px] text-brand-gray-500">{org.status}</div>
          </div>
        )}
      </div>
      <div className="mt-6 flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
          Save Organization
        </Button>
      </div>
      {stepUpDialog}
      {readiness && (
        <div className="mt-6 rounded-[12px] border border-[#f2f2f2] p-4">
          <p className="mb-3 text-[14px] font-semibold">Organization Readiness</p>
          <div className="grid gap-2 sm:grid-cols-2 text-[12px]">
            {Object.entries(readiness)
              .filter(([, v]) => v != null && typeof v !== 'object')
              .map(([k, v]) => {
                const isOk = v === true || String(v).toLowerCase() === 'complete' || String(v).toLowerCase() === 'ready';
                return (
                  <div key={k} className={cn('flex items-center justify-between rounded-[8px] px-3 py-2', isOk ? 'bg-[#eafaf0]' : 'bg-[#fff4e5]')}>
                    <span className="capitalize text-[#333]">{k.replace(/([A-Z])/g, ' $1')}</span>
                    <span className={cn('font-medium', isOk ? 'text-[#22a45d]' : 'text-[#ff8d28]')}>{String(v)}</span>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}

function SubscriptionTab() {
  const subscription = useLoad(getTenantSubscription);
  const invoices = useLoad(getTenantInvoices);
  const plans = useLoad(getTenantSubscriptionPlans);
  const [expandedInvId, setExpandedInvId] = useState<string | null>(null);
  const [expandedInvDetail, setExpandedInvDetail] = useState<TenantInvoice | null>(null);
  const [lifecycle, setLifecycle] = useState<SubscriptionLifecycle | null>(null);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  useEffect(() => {
    getTenantSubscriptionLifecycle().then(setLifecycle).catch(() => {});
  }, []);

  const sub = subscription.data;

  const statusColor = (s: string) =>
    s.toLowerCase() === 'active' ? 'text-[#34a853]' :
    s.toLowerCase() === 'pending' ? 'text-[#ff8d28]' : 'text-[#eb0000]';

  const openPayment = async (start: () => Promise<CheckoutSessionResponse>) => {
    try {
      await runWithStepUp(start, (session) => {
        if (session?.redirectUrl) window.location.assign(session.redirectUrl);
        else toast.error('The payment page did not open. Try again.');
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not start checkout');
    }
  };

  const handleCheckout = async (planId: string) => {
    setCheckingOut(planId);
    await openPayment(() => tenantSubscriptionCheckout(planId));
    setCheckingOut(null);
  };

  const openInvoiceDocument = async (invoiceId: string) => {
    try {
      await runWithStepUp(
        () => generateTenantInvoiceDocument(invoiceId),
        (document) => offerDocument(document ?? {}, 'Invoice')
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not get the invoice.');
    }
  };

  const toggleInvoice = (invoiceId: string) => {
    setExpandedInvDetail(null);
    if (expandedInvId === invoiceId) {
      setExpandedInvId(null);
      return;
    }
    setExpandedInvId(invoiceId);
    getTenantInvoice(invoiceId).then(setExpandedInvDetail).catch(() => {
      setExpandedInvId(null);
      toast.error('Could not load the invoice.');
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Current Plan */}
      <div className="rounded-[14px] bg-white p-6">
        <h3 className="mb-4 text-[15px] font-semibold">Current Plan</h3>
        {subscription.failed ? (
          <LoadError message="Your subscription could not be loaded." onRetry={subscription.reload} />
        ) : sub ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Plan', value: sub.planName || '—' },
              { label: 'Status', value: sub.status || '—', colored: true },
              { label: 'Billing Cycle', value: sub.billingCycle || '—' },
              { label: 'Next Billing', value: sub.nextBillingDate || '—' },
              { label: 'Amount', value: sub.amount ? `${sub.currency} ${sub.amount}` : '—' },
              { label: 'Max Users', value: sub.maxUsers != null ? String(sub.maxUsers) : 'Unlimited' },
            ].map(({ label, value, colored }) => (
              <div key={label} className="flex flex-col gap-0.5">
                <span className="text-[12px] text-brand-gray-500">{label}</span>
                <span className={cn('text-[14px] font-medium', colored ? statusColor(value) : '')}>
                  {value}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p role="status" className="text-[14px] text-brand-gray-500">Loading subscription…</p>
        )}
      </div>

      {/* Lifecycle */}
      {lifecycle && (
        <div className="rounded-[14px] bg-white p-6">
          <h3 className="mb-4 text-[15px] font-semibold">Subscription Lifecycle</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Current Status', value: lifecycle.currentStatus || '—', colored: true },
              { label: 'Previous Status', value: lifecycle.previousStatus || '—' },
              { label: 'Reason', value: lifecycle.reason || '—' },
              { label: 'Effective', value: lifecycle.effectiveAt ? new Date(lifecycle.effectiveAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—' },
            ].map(({ label, value, colored }) => (
              <div key={label} className="flex flex-col gap-0.5">
                <span className="text-[12px] text-brand-gray-500">{label}</span>
                <span className={cn('text-[14px] font-medium', colored ? statusColor(value) : '')}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Available Plans */}
      {plans.failed && <LoadError message="Available plans could not be loaded." onRetry={plans.reload} />}
      {plans.data && plans.data.length > 0 && (
        <div className="rounded-[14px] bg-white p-6">
          <h3 className="mb-4 text-[15px] font-semibold">Available Plans</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {plans.data.map((plan) => (
              <div key={plan.id} className="flex flex-col gap-2 rounded-[10px] border border-[#e5e7eb] p-4">
                <p className="text-[14px] font-semibold">{plan.name || plan.code}</p>
                {plan.description && <p className="text-[12px] text-brand-gray-500">{plan.description}</p>}
                <p className="text-[16px] font-bold text-brand-blue">
                  {plan.currency} {plan.price != null ? plan.price : '—'}
                  {plan.billingCycle && <span className="text-[11px] font-normal text-brand-gray-400"> / {plan.billingCycle}</span>}
                </p>
                {plan.maxUsers != null && <p className="text-[11px] text-brand-gray-400">Up to {plan.maxUsers} users</p>}
                {plan.id && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-1"
                    disabled={checkingOut === plan.id}
                    onClick={() => void handleCheckout(plan.id!)}
                  >
                    {checkingOut === plan.id ? <Loader2 className="mr-2 size-3.5 animate-spin" /> : null}
                    Select Plan
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invoices */}
      <div className="rounded-[14px] bg-white p-6">
        <h3 className="mb-4 text-[15px] font-semibold">Invoice History</h3>
        {invoices.failed ? (
          <LoadError message="Invoices could not be loaded." onRetry={invoices.reload} />
        ) : !invoices.data ? (
          <p role="status" className="text-[14px] text-brand-gray-500">Loading invoices…</p>
        ) : invoices.data.length === 0 ? (
          <p className="text-[14px] text-brand-gray-500">No invoices yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[#f2f2f2] text-left text-brand-gray-500">
                  {['Reference', 'Amount', 'Status', 'Date', 'Paid', 'Actions'].map((h) => (
                    <th key={h} className="pb-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.data.map((inv) => {
                  const isPaid = /paid|success/i.test(inv.status ?? '');
                  const isExpanded = expandedInvId === inv.id;
                  return (
                    <Fragment key={inv.id}>
                      <tr className="border-b border-[#f2f2f2]">
                        <td className="py-3 font-mono">{inv.reference || inv.id}</td>
                        <td className="py-3">{inv.currency} {inv.amount}</td>
                        <td className={cn('py-3 font-medium', statusColor(inv.status))}>{inv.status}</td>
                        <td className="py-3">{inv.createdAt}</td>
                        <td className="py-3">{inv.paidAt || '—'}</td>
                        <td className="py-3">
                          <span className="flex items-center gap-2">
                            {!isPaid && inv.id && (
                              <button
                                type="button"
                                className="text-[11px] font-medium text-brand-blue hover:underline"
                                onClick={() => void openPayment(() => checkoutTenantInvoice(inv.id!))}
                              >Pay</button>
                            )}
                            {inv.id && (
                              <button
                                type="button"
                                className="text-[11px] font-medium text-brand-gray-500 hover:underline"
                                onClick={() => void openInvoiceDocument(inv.id!)}
                              >Download</button>
                            )}
                            {inv.id && (
                              <button
                                type="button"
                                className="text-[11px] font-medium text-brand-gray-500 hover:underline"
                                onClick={() => toggleInvoice(inv.id!)}
                              >{isExpanded ? 'Hide' : 'View'}</button>
                            )}
                          </span>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-[#f9fafb]">
                          <td colSpan={6} className="px-2 py-2 text-[11px] text-brand-gray-500">
                            {expandedInvDetail === null
                              ? 'Loading…'
                              : `Ref: ${expandedInvDetail.reference || '—'} | ${expandedInvDetail.currency} ${expandedInvDetail.amount} | Status: ${expandedInvDetail.status || '—'} | Created: ${expandedInvDetail.createdAt || '—'} | Paid: ${expandedInvDetail.paidAt || '—'}`}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {stepUpDialog}
    </div>
  );
}

function ProfileTab() {
  const branding = useLoad(getTenantBranding);
  const profile = useLoad(getProfile);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const save = (change: () => Promise<unknown>, done: string, reload: () => void) =>
    runWithStepUp(change, () => {
      toast.success(done);
      reload();
    });

  const church = branding.data;
  const account = profile.data;

  return (
    <div className="rounded-[14px] bg-white p-6">
      {branding.failed ? (
        <LoadError message="The church name could not be loaded." onRetry={branding.reload} />
      ) : church ? (
        <Field
          label="Church Name"
          value={church.name ?? ''}
          onSave={(name) =>
            save(() => updateTenantBranding({ ...church, name }), 'Church name saved', branding.reload)
          }
        />
      ) : null}
      {profile.failed ? (
        <LoadError message="Your contact details could not be loaded." onRetry={profile.reload} className="mt-3" />
      ) : account ? (
        <>
          <Field
            label="Email"
            value={account.email ?? ''}
            onSave={(email) => save(() => updateProfile({ email }), 'Email saved', profile.reload)}
          />
          <Field
            label="Phone number"
            value={account.mobilePhone ?? ''}
            onSave={(mobilePhone) => save(() => updateProfile({ mobilePhone }), 'Phone number saved', profile.reload)}
          />
        </>
      ) : (
        <TabLoading />
      )}
      {stepUpDialog}
    </div>
  );
}

function NotificationsTab() {
  const preferences = useLoad(getTenantNotificationSettings);
  const history = useLoad(getTenantNotificationMessages);
  const [edits, setEdits] = useState<Partial<TenantNotificationSettings>>({});
  const [saving, setSaving] = useState(false);
  const [selectedMsg, setSelectedMsg] = useState<NotificationMessage | null>(null);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const handleViewMessage = (id: string) => {
    getTenantNotificationMessage(id)
      .then((msg) => setSelectedMsg(msg))
      .catch(() => { toast.error('Could not load notification details.'); });
  };

  const settings = preferences.data ? { ...preferences.data, ...edits } : null;

  const toggle = (key: 'subscriptionExpiryRemindersEnabled' | 'inactiveTenantRemindersEnabled') => {
    setEdits((prev) => ({ ...prev, [key]: !settings?.[key] }));
  };

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await runWithStepUp(
        () => updateTenantNotificationSettings(settings),
        () => {
          toast.success('Notification settings saved');
          setEdits({});
          preferences.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save notification settings');
    } finally {
      setSaving(false);
    }
  };

  const messages = history.data ?? [];

  return (
    <div className="rounded-[14px] bg-white p-6">
      {preferences.failed ? (
        <LoadError message="Notification settings could not be loaded." onRetry={preferences.reload} />
      ) : !settings ? (
        <TabLoading />
      ) : (
        <>
          <Toggle
            label="Subscription expiry reminders"
            on={settings.subscriptionExpiryRemindersEnabled ?? false}
            onChange={() => toggle('subscriptionExpiryRemindersEnabled')}
          />
          <Toggle
            label="Inactive account reminders"
            on={settings.inactiveTenantRemindersEnabled ?? false}
            onChange={() => toggle('inactiveTenantRemindersEnabled')}
          />
          <div className="mt-4 flex justify-end">
            <Button size="sm" onClick={save} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
              Save
            </Button>
          </div>
        </>
      )}
      {stepUpDialog}

      {history.failed && (
        <LoadError message="Notification history could not be loaded." onRetry={history.reload} className="mt-5" />
      )}
      {messages.length > 0 && (
        <div className="mt-5 rounded-[12px] border border-[#f2f2f2] p-4">
          <p className="mb-3 text-[14px] font-semibold">Notification History</p>
          <div className="flex flex-col divide-y divide-[#f2f2f2]">
            {messages.slice(0, 10).map((msg, i) => (
              <div key={msg.id ?? i} className="flex items-center justify-between py-2 text-[12px]">
                <div>
                  <p className="font-medium">{msg.subject ?? msg.ruleType ?? '—'}</p>
                  <p className="text-brand-gray-500">{msg.channel ?? ''} {msg.sentAt ? `· ${new Date(msg.sentAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ''}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-medium', msg.status?.toLowerCase() === 'sent' ? 'bg-[#eafaf0] text-[#22a45d]' : 'bg-[#fff4e5] text-[#ff8d28]')}>{msg.status ?? '—'}</span>
                  {msg.id && <button type="button" onClick={() => handleViewMessage(msg.id!)} className="text-brand-blue hover:underline">View</button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedMsg && (
        <Dialog.Root open onOpenChange={(v) => { if (!v) setSelectedMsg(null); }}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
            <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[92%] max-w-[460px] max-h-[80vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
              <div className="flex items-center justify-between mb-5">
                <Dialog.Title className="text-[18px] font-bold">Notification Detail</Dialog.Title>
                <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
              </div>
              <div className="flex flex-col gap-3 text-[13px]">
                {(['subject', 'channel', 'ruleType', 'status', 'scheduledAt', 'sentAt'] as const).map((k) => selectedMsg[k] ? (
                  <div key={k} className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-brand-gray-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="font-medium">{String(selectedMsg[k])}</span>
                  </div>
                ) : null)}
                {selectedMsg.body && (
                  <div>
                    <span className="text-[11px] text-brand-gray-500">Body</span>
                    <p className="mt-1 rounded-[8px] bg-[#f6f8fc] p-3 text-[12px]">{selectedMsg.body}</p>
                  </div>
                )}
                {selectedMsg.recipients && selectedMsg.recipients.length > 0 && (
                  <div>
                    <span className="text-[11px] text-brand-gray-500">Recipients ({selectedMsg.recipients.length})</span>
                    <div className="mt-1 flex flex-col gap-1 text-[11px]">
                      {selectedMsg.recipients.slice(0, 5).map((r, i) => (
                        <div key={i} className="rounded-[6px] bg-[#f6f8fc] px-3 py-1.5">{r.targetEmail ?? r.targetPhone ?? r.channel ?? '—'} · {r.deliveryStatus ?? '—'}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </div>
  );
}

/** Resolves to null when the church has not set up a merchant account. */
const loadMerchantAccount = () =>
  getTenantMerchantAccount().catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  });

const loadBillingPayments = () => getTenantBillingPayments().then((page) => page.content ?? []);

function PaymentBillingTab() {
  const payments = useLoad(loadBillingPayments);
  const merchant = useLoad(loadMerchantAccount);
  const [onboarding, setOnboarding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applicationReference, setApplicationReference] = useState('');
  const [submitFormOpen, setSubmitFormOpen] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const merchantAccount = merchant.data;

  const handleStartOnboarding = async () => {
    setOnboarding(true);
    try {
      await runWithStepUp(startTenantMerchantAccountOnboarding, (result) => {
        const url = result?.applicationUrl;
        if (typeof url === 'string') window.open(url, '_blank', 'noopener,noreferrer');
        toast.success('Merchant account onboarding started');
        merchant.reload();
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not start onboarding');
    } finally {
      setOnboarding(false);
    }
  };

  const handleSubmitMerchant = async () => {
    setSubmitting(true);
    try {
      await runWithStepUp(
        () => submitTenantMerchantAccount({ externalApplicationReference: applicationReference.trim() }),
        () => {
          toast.success('Merchant account submitted.');
          setSubmitFormOpen(false);
          merchant.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not submit merchant account.');
    } finally {
      setSubmitting(false);
    }
  };

  const openReceipt = async (paymentId: string) => {
    try {
      await runWithStepUp<GeneratedDocument>(
        () => getTenantBillingPaymentReceipt(paymentId),
        (receipt) => offerDocument(receipt ?? {}, 'Receipt')
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not get receipt.');
    }
  };

  const submitToken = async (paymentReference: string) => {
    const token = window.prompt('Enter payment token:');
    if (!token) return;
    try {
      await runWithStepUp(
        () => submitPaymentToken(paymentReference, token),
        () => {
          toast.success('Payment token submitted.');
          payments.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Token submission failed.');
    }
  };

  const fmtDate = (iso: string) => {
    if (!iso) return '';
    try { return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }); }
    catch { return iso; }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Merchant Account */}
      <div className="rounded-[14px] bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">Merchant Account</h3>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => void handleStartOnboarding()} disabled={onboarding} className="gap-1.5">
              {onboarding ? <Loader2 className="size-3.5 animate-spin" /> : null}
              {merchantAccount ? 'Re-onboard' : 'Start Onboarding'}
            </Button>
            <Button size="sm" onClick={() => setSubmitFormOpen(true)} className="gap-1.5">Submit</Button>
          </div>
        </div>
        {merchant.failed ? (
          <LoadError message="The merchant account could not be loaded." onRetry={merchant.reload} />
        ) : merchant.data === undefined ? (
          <p role="status" className="text-[13px] text-brand-gray-500">Loading merchant account…</p>
        ) : merchantAccount ? (
          <div className="grid gap-3 sm:grid-cols-2 text-[13px]">
            {Object.entries(merchantAccount)
              .filter(([, v]) => v != null && v !== '' && typeof v !== 'object')
              .slice(0, 8)
              .map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-brand-gray-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                  <span className="font-medium">{String(v)}</span>
                </div>
              ))}
          </div>
        ) : (
          <p className="text-[13px] text-brand-gray-500">No merchant account configured. Start onboarding to accept payments.</p>
        )}
      </div>

      {/* Billing Payments */}
      <div className="rounded-[14px] bg-white p-6">
        <h3 className="mb-4 text-[15px] font-semibold">Billing Payments</h3>
        {payments.failed ? (
          <LoadError message="Billing payments could not be loaded." onRetry={payments.reload} />
        ) : !payments.data ? (
          <p role="status" className="text-[14px] text-brand-gray-500">Loading payments…</p>
        ) : payments.data.length === 0 ? (
          <p className="text-[14px] text-brand-gray-500">No billing payment records available.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[#f2f2f2] text-left text-brand-gray-500">
                  {['Reference', 'Amount', 'Status', 'Date', 'Actions'].map((h) => (
                    <th key={h} className="pb-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.data.map((p, i) => {
                  const ref = p.paymentReference ?? p.id ?? '—';
                  const currency = p.currency ?? '';
                  const amount = p.amount != null ? `${currency} ${p.amount}` : '—';
                  const status = p.status ?? '—';
                  const date = fmtDate(p.requestedAt ?? p.paidAt ?? '');
                  const isPaid = ['success', 'succeeded', 'paid'].includes(status.toLowerCase());
                  const statusColorClass = isPaid ? 'text-[#34a853]' : status.toLowerCase().includes('fail') ? 'text-[#eb0000]' : 'text-[#ff8d28]';
                  return (
                    <tr key={p.id ?? i} className="border-b border-[#f2f2f2]">
                      <td className="py-3 font-mono">{ref}</td>
                      <td className="py-3">{amount}</td>
                      <td className={cn('py-3 font-medium', statusColorClass)}>{status}</td>
                      <td className="py-3">{date}</td>
                      <td className="py-3">
                        {isPaid && p.id && (
                          <button
                            type="button"
                            className="text-[11px] font-medium text-brand-blue hover:underline"
                            onClick={() => void openReceipt(p.id!)}
                          >Receipt</button>
                        )}
                        {!isPaid && p.paymentReference && (
                          <button
                            type="button"
                            className="ml-2 text-[11px] font-medium text-[#ff8d28] hover:underline"
                            onClick={() => void submitToken(p.paymentReference!)}
                          >Submit Token</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submit Merchant Account Modal */}
      {submitFormOpen && (
        <Dialog.Root open onOpenChange={(v) => { if (!v) setSubmitFormOpen(false); }}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
            <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[92%] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
              <div className="flex items-center justify-between mb-5">
                <Dialog.Title className="text-[18px] font-bold">Submit Merchant Account</Dialog.Title>
                <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
              </div>
              <p className="mb-4 text-[13px] text-brand-gray-500">Enter the reference you received when you completed the application with the payment provider.</p>
              <label className="flex flex-col gap-1 text-[12px] font-medium">
                Application reference
                <input
                  className="h-[38px] rounded-[6px] border border-[#ddd] px-3 text-[13px] font-normal outline-none focus:border-brand-blue"
                  value={applicationReference}
                  onChange={(e) => setApplicationReference(e.target.value)}
                />
              </label>
              <div className="mt-5 flex gap-3">
                <Button onClick={() => void handleSubmitMerchant()} disabled={submitting || !applicationReference.trim()} className="flex-1 gap-1.5">
                  {submitting ? <Loader2 className="size-3.5 animate-spin" /> : null}
                  Submit
                </Button>
                <Dialog.Close asChild>
                  <Button variant="outline" className="flex-1">Cancel</Button>
                </Dialog.Close>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
      {stepUpDialog}
    </div>
  );
}

/* ---- Campuses Tab ---- */

type Campus = { id: string; code: string; name: string; address: string; active: boolean };

function CampusesTab() {
  const loaded = useLoad(getTenantCampuses);
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', address: '' });
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const campuses: Campus[] = (loaded.data ?? [])
    .map((c) => ({
      id: String(c.id ?? ''),
      code: String(c.code ?? ''),
      name: String(c.name ?? ''),
      address: String(c.address ?? ''),
      active: c.active !== false,
    }))
    .filter((c) => c.id || c.name);

  const openAdd = () => { setForm({ code: '', name: '', address: '' }); setAdding(true); setEditId(null); };
  const openEdit = (c: Campus) => { setForm({ code: c.code, name: c.name, address: c.address }); setEditId(c.id); setAdding(false); };
  const cancel = () => { setAdding(false); setEditId(null); };

  const save = async () => {
    setSaving(true);
    try {
      await runWithStepUp<unknown>(
        () => (editId ? updateTenantCampus(editId, form) : createTenantCampus(form)),
        () => {
          toast.success(editId ? 'Campus saved.' : 'Campus created.');
          cancel();
          loaded.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save the campus.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCampus = async (id: string) => {
    try {
      await runWithStepUp(
        () => deleteTenantCampus(id),
        () => {
          toast.success('Campus deleted.');
          loaded.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not delete the campus.');
    }
  };

  const activeForm = adding || editId !== null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[14px] font-semibold">Campus Locations</p>
          <p className="text-[12px] text-brand-gray-500">Manage the physical campuses for your organisation.</p>
        </div>
        {!activeForm && (
          <button
            type="button"
            onClick={openAdd}
            className="flex items-center gap-1.5 rounded-[8px] bg-brand-blue px-4 py-2 text-[13px] font-medium text-white hover:opacity-90"
          >
            <Plus className="size-3.5" /> Add Campus
          </button>
        )}
      </div>

      {activeForm && (
        <div className="rounded-[12px] border border-[#e5e7eb] bg-[#f9fafb] p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[13px] font-semibold">{adding ? 'New Campus' : 'Edit Campus'}</p>
            <button type="button" onClick={cancel} aria-label="Cancel"><X className="size-4 text-brand-gray-400" /></button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] text-brand-gray-500">Name*</label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Main Campus"
                className="h-[40px] text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-brand-gray-500">Code*</label>
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="HQ"
                maxLength={10}
                className="h-[40px] text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-brand-gray-500">Address</label>
              <Input
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                placeholder="100 Church Street"
                className="h-[40px] text-[13px]"
              />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={saving || !form.name || !form.code}
              className="rounded-[7px] bg-brand-blue px-4 py-1.5 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
            >
              {adding ? 'Create' : 'Save'}
            </button>
            <button type="button" onClick={cancel} className="rounded-[7px] border border-[#e5e7eb] px-4 py-1.5 text-[13px] text-brand-gray-500 hover:bg-[#f4f4f4]">
              Cancel
            </button>
          </div>
        </div>
      )}

      {loaded.failed ? (
        <LoadError message="Campuses could not be loaded." onRetry={loaded.reload} />
      ) : !loaded.data ? (
        <div role="status" className="flex items-center gap-2 py-6 text-[13px] text-brand-gray-400">
          <Loader2 className="size-4 animate-spin" /> Loading campuses…
        </div>
      ) : campuses.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-brand-gray-400">No campuses yet. Add your first campus above.</p>
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[#ededed]">
          <table className="w-full min-w-[480px] border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-[#f0f0f0] bg-[#fafafa] text-brand-gray-500">
                <th className="px-4 py-3 text-left font-medium">Name</th>
                <th className="px-4 py-3 text-left font-medium">Code</th>
                <th className="px-4 py-3 text-left font-medium">Address</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {campuses.map((c) => (
                <tr key={c.id} className="border-b border-[#f8f8f8] last:border-0 hover:bg-[#fafafa]">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3 text-brand-gray-500">{c.code}</td>
                  <td className="px-4 py-3 text-brand-gray-500">{c.address || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium', c.active ? 'bg-[#eafaf0] text-[#22a45d]' : 'bg-[#f5f5f5] text-brand-gray-500')}>
                      {c.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`} className="text-brand-gray-400 hover:text-brand-blue">
                        <PencilLine className="size-3.5" />
                      </button>
                      <button type="button" onClick={() => setDeleteId(c.id)} aria-label={`Delete ${c.name}`} className="text-brand-gray-400 hover:text-[#eb0000]">
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmModal
        open={deleteId !== null}
        onOpenChange={(open) => { if (!open) setDeleteId(null); }}
        onConfirm={() => {
          const id = deleteId;
          setDeleteId(null);
          if (id) void deleteCampus(id);
        }}
      />
      {stepUpDialog}
    </div>
  );
}

function TabContent({ tab }: { tab: string }) {
  if (tab === 'Profile') return <ProfileTab />;
  if (tab === 'Organization') return <OrganizationTab />;
  if (tab === 'Church branding') return <BrandingTab />;
  if (tab === 'Subscription') return <SubscriptionTab />;
  if (tab === 'Security') return <SecurityTab />;
  if (tab === 'Notifications') return <NotificationsTab />;
  if (tab === 'Payment & Billing') return <PaymentBillingTab />;
  if (tab === 'Custom Domain') return <CustomDomainPanel />;
  return <CampusesTab />;
}

export function SettingsContent() {
  const [tab, setTab] = useState('Profile');
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[26px] font-bold lg:text-[32px]">Settings</h1>

      <div className="flex flex-wrap gap-6 border-b border-[#ededed]">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'pb-3 text-[14px] transition-colors',
              tab === t
                ? '-mb-px border-b-2 border-brand-blue font-medium text-brand-blue'
                : 'text-brand-gray-500 hover:text-black'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <TabContent tab={tab} />
    </div>
  );
}
