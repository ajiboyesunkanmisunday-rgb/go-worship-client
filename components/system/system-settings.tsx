'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api/client';
import {
  getSystemBranding,
  updateSystemBranding,
  activateSystemBranding,
  deleteSystemBranding,
  getSystemBrandingAssets,
  uploadSystemBrandingAsset,
  deleteSystemBrandingAsset,
  getSystemPaymentGateways,
  createSystemPaymentGateway,
  updateSystemPaymentGateway,
  setSystemPaymentGatewayActive,
  setSystemPlatformDefaultGateway,
  type SystemBrandingUpdatePayload,
  type SystemPaymentGateway,
  type SystemBrandingAsset,
  type CreatePaymentGatewayPayload,
} from '@/lib/api/system';
import { changePassword as apiChangePassword, isStepUpChallenge } from '@/lib/api/auth';
import type { StepUpMfaChallengeResponse } from '@/lib/api/auth';
import { StepUpMfaDialog } from '@/components/shared/step-up-mfa-dialog';
import { MfaManager } from '@/components/shared/mfa-manager';
import { RefreshCw, CheckCircle2, AlertCircle, XCircle, Clock, KeyRound, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';

const TABS = [
  'General',
  'Branding',
  'Payments',
  'Email',
  'SMS',
  'Security',
  'System Health',
] as const;
type Tab = (typeof TABS)[number];

function Field({
  label,
  placeholder,
  required,
  defaultValue,
  name,
}: {
  label: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  name?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-[#333]">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </span>
      <Input
        name={name}
        className="h-[48px]"
        placeholder={placeholder}
        defaultValue={defaultValue}
      />
    </label>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-[#eee] p-6">
      <h2 className="text-[16px] font-bold">{title}</h2>
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">{children}</div>
    </div>
  );
}

type ConfigMap = Record<string, string>;

// ── System Health ──────────────────────────────────────────────────────────

type HealthStatus = 'ok' | 'degraded' | 'down' | 'unknown';

interface ServiceHealth {
  name: string;
  status: HealthStatus;
  responseMs?: number;
  detail?: string;
}


function statusColor(s: HealthStatus) {
  if (s === 'ok')       return 'text-emerald-600';
  if (s === 'degraded') return 'text-amber-500';
  if (s === 'down')     return 'text-red-500';
  return 'text-brand-gray-400';
}

function StatusIcon({ status }: { status: HealthStatus }) {
  const cls = cn('h-4 w-4 shrink-0', statusColor(status));
  if (status === 'ok')       return <CheckCircle2 className={cls} />;
  if (status === 'degraded') return <AlertCircle  className={cls} />;
  if (status === 'down')     return <XCircle       className={cls} />;
  return <Clock className={cls} />;
}

function statusLabel(s: HealthStatus) {
  if (s === 'ok')       return 'Operational';
  if (s === 'degraded') return 'Degraded';
  if (s === 'down')     return 'Down';
  return 'Unknown';
}

function parseHealth(data: unknown): ServiceHealth[] {
  if (!data || typeof data !== 'object') return [];
  const obj = data as Record<string, unknown>;

  // Spring Actuator format: { status, components: { db: { status, details }, ... } }
  if (obj.components && typeof obj.components === 'object') {
    const components = obj.components as Record<string, { status?: string; details?: Record<string, unknown> }>;
    const NAME_MAP: Record<string, string> = {
      db: 'Database', redis: 'Cache (Redis)', mail: 'Email Service',
      diskSpace: 'File Storage', ping: 'API Gateway',
    };
    return Object.entries(components).map(([key, val]) => ({
      name: NAME_MAP[key] ?? key.charAt(0).toUpperCase() + key.slice(1),
      status: val.status?.toLowerCase() === 'up' ? 'ok'
             : val.status?.toLowerCase() === 'down' ? 'down'
             : 'degraded',
      detail: val.details ? Object.entries(val.details).map(([k, v]) => `${k}: ${v}`).join(', ') : undefined,
    }));
  }

  // Custom flat format: { api: 'up', database: 'up', payments: 'degraded', ... }
  const LABEL_MAP: Record<string, string> = {
    api: 'API Gateway', database: 'Database', db: 'Database',
    payments: 'Payment Gateway', email: 'Email Service', sms: 'SMS Service',
    cache: 'Cache (Redis)', redis: 'Cache (Redis)', storage: 'File Storage',
    queue: 'Job Queue', jobs: 'Job Queue',
  };
  const results: ServiceHealth[] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' || (typeof v === 'object' && v !== null && 'status' in (v as object))) {
      const rawStatus = typeof v === 'string' ? v : (v as Record<string, unknown>).status as string;
      const s = rawStatus?.toLowerCase();
      results.push({
        name: LABEL_MAP[k] ?? k.charAt(0).toUpperCase() + k.slice(1),
        status: s === 'up' || s === 'ok' || s === 'healthy' ? 'ok'
               : s === 'degraded' || s === 'slow' ? 'degraded'
               : s === 'down' || s === 'error' ? 'down'
               : 'unknown',
      });
    }
  }
  return results.length ? results : [];
}

// ── Security ───────────────────────────────────────────────────────────────

function SecurityPanel() {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwStepUp, setPwStepUp] = useState<StepUpMfaChallengeResponse | null>(null);

  const updatePassword = async () => {
    if (!currentPw) { toast.error('Enter your current password'); return; }
    if (!newPw || newPw.length < 8) { toast.error('New password must be at least 8 characters'); return; }
    if (newPw !== confirmPw) { toast.error('Passwords do not match'); return; }
    setPwSaving(true);
    try {
      const result = await apiChangePassword(currentPw, newPw, confirmPw);
      if (isStepUpChallenge(result)) {
        setPwStepUp(result);
      } else {
        toast.success('Password updated successfully');
        setCurrentPw(''); setNewPw(''); setConfirmPw('');
      }
    } catch (e) {
      const msg =
        e instanceof ApiError && e.status === 409
          ? 'Password change requires MFA verification, but the server is unable to process it right now. Please try again later or contact support.'
          : e instanceof Error
            ? e.message
            : 'Failed to change password';
      toast.error(msg, { duration: 8000 });
    } finally {
      setPwSaving(false);
    }
  };


  return (
    <div className="flex flex-col gap-6">
      {/* Password */}
      <div className="rounded-[14px] border border-[#eee] p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="size-5 text-[#555]" />
          <h2 className="text-[16px] font-bold">Password</h2>
        </div>
        <p className="mt-1 text-[13px] text-brand-gray-500">
          Use a strong password you don&apos;t reuse anywhere else.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">Current Password</span>
            <PasswordInput containerProps={{ className: 'h-[48px]' }} value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">New Password</span>
            <PasswordInput containerProps={{ className: 'h-[48px]' }} value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">Confirm Password</span>
            <PasswordInput containerProps={{ className: 'h-[48px]' }} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
          </label>
        </div>
        <Button
          className="mt-5 h-[44px] px-6"
          disabled={pwSaving}
          onClick={updatePassword}
        >
          {pwSaving ? 'Updating…' : 'Update password'}
        </Button>
      </div>

      {/* 2FA */}
      <MfaManager />

      {pwStepUp && (
        <StepUpMfaDialog
          challenge={pwStepUp}
          onSuccess={() => {
            toast.success('Password updated successfully');
            setCurrentPw(''); setNewPw(''); setConfirmPw('');
            setPwStepUp(null);
          }}
          onClose={() => setPwStepUp(null)}
        />
      )}
    </div>
  );
}

function SystemHealthPanel() {
  const [services] = useState<ServiceHealth[]>([]);
  // /system/health and /actuator/health not in backend API — disabled.
  const [checkedAt] = useState<Date>(() => new Date());

  const overallOk = services.every((s) => s.status === 'ok');
  const anyDown   = services.some((s) => s.status === 'down');
  const overall: HealthStatus = anyDown ? 'down' : overallOk ? 'ok' : 'degraded';
  const overallLabel = anyDown ? 'Partial outage' : overallOk ? 'All systems operational' : 'Some systems degraded';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4 rounded-[14px] border border-[#eee] px-6 py-4">
        <div className="flex items-center gap-3">
          <StatusIcon status={overall} />
          <div>
            <p className={cn('text-[15px] font-semibold', statusColor(overall))}>{overallLabel}</p>
            {checkedAt && (
              <p className="text-[12px] text-brand-gray-500">
                Last checked {checkedAt.toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {services.map((svc) => (
          <div
            key={svc.name}
            className="flex flex-col gap-2 rounded-[12px] border border-[#eee] px-5 py-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#333]">{svc.name}</span>
              <StatusIcon status={svc.status} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={cn('text-[12px] font-medium', statusColor(svc.status))}>
                {statusLabel(svc.status)}
              </span>
              {svc.responseMs !== undefined && (
                <span className="text-[11px] text-brand-gray-400">{svc.responseMs} ms</span>
              )}
            </div>
            {svc.detail && (
              <p className="truncate text-[11px] text-brand-gray-400" title={svc.detail}>
                {svc.detail}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Payments Panel ────────────────────────────────────────────────────────

type GatewayForm = {
  gatewayType: string;
  environment: string;
  displayName: string;
};

const EMPTY_GW: GatewayForm = { gatewayType: '', environment: 'PRODUCTION', displayName: '' };

function PaymentsPanel() {
  const [gateways, setGateways] = useState<SystemPaymentGateway[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SystemPaymentGateway | null>(null);
  const [form, setForm] = useState<GatewayForm>(EMPTY_GW);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSystemPaymentGateways()
      .then((arr) => { setGateways(arr); })
      .catch(() => {});
  }, []);

  function openAdd() { setEditing(null); setForm(EMPTY_GW); setModalOpen(true); }
  function openEdit(gw: SystemPaymentGateway) {
    setEditing(gw);
    setForm({
      gatewayType: gw.gatewayType ?? '',
      environment: gw.environment ?? 'PRODUCTION',
      displayName: gw.displayName ?? '',
    });
    setModalOpen(true);
  }

  function saveGateway() {
    setSaving(true);
    const payload: CreatePaymentGatewayPayload = {
      gatewayType: form.gatewayType,
      environment: form.environment || undefined,
      displayName: form.displayName || undefined,
    };
    const promise = editing?.id
      ? updateSystemPaymentGateway(editing.id, payload)
      : createSystemPaymentGateway(payload);
    promise
      .then((saved) => {
        setModalOpen(false);
        if (editing?.id) {
          setGateways((prev) => prev.map((g) => g.id === editing.id ? { ...g, ...saved } : g));
          toast.success('Gateway updated.');
        } else {
          setGateways((prev) => [...prev, saved]);
          toast.success('Gateway added.');
        }
      })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not save gateway.'))
      .finally(() => setSaving(false));
  }

  function toggleActive(gw: SystemPaymentGateway) {
    if (!gw.id) return;
    const next = !gw.active;
    setSystemPaymentGatewayActive(gw.id, next)
      .then(() => {
        setGateways((prev) => prev.map((g) => g.id === gw.id ? { ...g, active: next } : g));
        toast.success(next ? 'Gateway activated.' : 'Gateway deactivated.');
      })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not update gateway.'));
  }

  function setPlatformDefault(gw: SystemPaymentGateway) {
    if (!gw.id) return;
    setSystemPlatformDefaultGateway(gw.id, gw.environment)
      .then(() => {
        setGateways((prev) => prev.map((g) => ({ ...g, platformDefault: g.id === gw.id })));
        toast.success('Platform default updated.');
      })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not set default.'));
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between rounded-[14px] border border-[#eee] p-6">
        <div>
          <h2 className="text-[16px] font-bold">Payment Gateways</h2>
          <p className="mt-0.5 text-[13px] text-brand-gray-500">Manage payment providers</p>
        </div>
        <Button type="button" onClick={openAdd} className="gap-1.5">
          <Plus className="size-4" />
          Add Gateway
        </Button>
      </div>

      {gateways.length === 0 ? (
        <div className="rounded-[14px] border border-[#eee] p-8 text-center text-[13px] text-brand-gray-500">No payment gateways configured</div>
      ) : (
        <div className="overflow-x-auto rounded-[14px] border border-[#eee]">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="bg-brand-blue text-left text-[13px] text-white">
                {['Gateway', 'Environment', 'Display Name', 'Active', 'Default', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium first:rounded-l-[8px] last:rounded-r-[8px]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gateways.map((gw, i) => (
                <tr key={gw.id ?? i} className="border-b border-[#f2f2f2] text-[12px]">
                  <td className="px-4 py-3 font-medium">{gw.gatewayType}</td>
                  <td className="px-4 py-3 capitalize">{gw.environment ?? '—'}</td>
                  <td className="px-4 py-3">{gw.displayName ?? '—'}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(gw)}
                      className={cn('rounded-full px-3 py-1 text-[11px] font-medium', gw.active ? 'bg-[#eafaf0] text-[#22a45d]' : 'bg-[#fde8e8] text-[#eb0000]')}
                    >
                      {gw.active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    {gw.platformDefault ? (
                      <span className="text-[11px] font-medium text-brand-blue">Default</span>
                    ) : (
                      <button type="button" onClick={() => setPlatformDefault(gw)} className="text-[11px] text-brand-gray-500 underline hover:no-underline">Set default</button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => openEdit(gw)} className="text-[11px] font-medium text-brand-blue hover:underline">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-[92%] max-w-[460px] rounded-[16px] bg-white p-7">
            <h2 className="text-[18px] font-bold">{editing ? 'Edit Gateway' : 'Add Payment Gateway'}</h2>
            <div className="mt-5 flex flex-col gap-4">
              {([
                { key: 'gatewayType', label: 'Gateway Type *', placeholder: 'STRIPE, PAYPAL, LEADREMIT_PAY' },
                { key: 'environment', label: 'Environment', placeholder: 'LOCAL, STAGING, SANDBOX, PRODUCTION' },
                { key: 'displayName', label: 'Display Name', placeholder: 'Optional label' },
              ] as const).map(({ key, label, placeholder }) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-medium">{label}</label>
                  <input
                    className="rounded-[6px] border border-[#e5e5e5] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={saveGateway} disabled={!form.gatewayType || saving} className="flex h-[44px] flex-1 items-center justify-center rounded-[8px] bg-brand-blue text-[14px] font-medium text-white disabled:opacity-50">
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Gateway'}
              </button>
              <button type="button" onClick={() => setModalOpen(false)} className="flex h-[44px] flex-1 items-center justify-center rounded-[8px] border border-[#ddd] text-[14px]">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Branding Assets Panel ─────────────────────────────────────────────────

function BrandingAssetsPanel() {
  const [assets, setAssets] = useState<SystemBrandingAsset[]>([]);
  const [activating, setActivating] = useState(false);
  const [deletingBranding, setDeletingBranding] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadCategory, setUploadCategory] = useState('logo');

  useEffect(() => {
    getSystemBrandingAssets()
      .then((arr) => { setAssets(arr); })
      .catch(() => {});
  }, []);

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadSystemBrandingAsset(uploadCategory, file)
      .then((asset) => {
        setAssets((prev) => [...prev, asset]);
        toast.success('Asset uploaded.');
      })
      .catch((err: unknown) => toast.error(err instanceof Error ? err.message : 'Upload failed.'))
      .finally(() => { if (fileRef.current) fileRef.current.value = ''; });
  }

  function removeAsset(id: string) {
    deleteSystemBrandingAsset(id)
      .then(() => { setAssets((prev) => prev.filter((a) => a.id !== id)); toast.success('Asset deleted.'); })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Delete failed.'));
  }

  function activateBranding() {
    setActivating(true);
    activateSystemBranding()
      .then(() => toast.success('Branding activated.'))
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Activate failed.'))
      .finally(() => setActivating(false));
  }

  function handleDeleteBranding() {
    if (!confirm('Delete all branding? This cannot be undone.')) return;
    setDeletingBranding(true);
    deleteSystemBranding()
      .then(() => { setAssets([]); toast.success('Branding deleted.'); })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Delete failed.'))
      .finally(() => setDeletingBranding(false));
  }

  return (
    <div className="rounded-[14px] border border-[#eee] p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[16px] font-bold">Branding Assets</h2>
          <p className="mt-0.5 text-[13px] text-brand-gray-500">Logos, favicons, and imagery</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value)}
            className="h-[36px] rounded-[6px] border border-[#e5e5e5] px-2 text-[12px] text-[#333]"
          >
            {['logo', 'favicon', 'banner', 'icon'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#ddd] px-3 text-[13px] text-[#333] hover:bg-[#f5f5f5]"
          >
            <Upload className="size-4" />
            Upload
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
        </div>
      </div>
      {assets.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {assets.map((a) => (
            <div key={a.id} className="relative flex flex-col items-center gap-2 rounded-[8px] border border-[#eee] p-3">
              {a.url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.url} alt={a.category} className="h-[48px] w-auto object-contain" />
              )}
              <p className="max-w-full truncate text-[11px] text-brand-gray-500">{a.category ?? a.fileName ?? '—'}</p>
              {a.id && (
                <button
                  type="button"
                  onClick={() => removeAsset(a.id!)}
                  className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full text-[#eb0000] hover:bg-[#fde8e8]"
                  aria-label="Delete asset"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 border-t border-[#f0f0f0] pt-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#1a1a1a]">Activate branding</p>
            <p className="mt-0.5 text-[12px] text-brand-gray-500">Apply your uploaded assets as the live platform branding.</p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={activateBranding}
            disabled={activating}
            className="shrink-0"
          >
            {activating ? 'Activating…' : 'Activate branding'}
          </Button>
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-[10px] border border-[#fde8e8] bg-[#fff8f8] p-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#eb0000]">Reset branding</p>
            <p className="mt-0.5 text-[12px] text-[#c0392b]">Remove all uploaded branding assets and revert to the default platform appearance.</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={handleDeleteBranding}
            disabled={deletingBranding}
            className="shrink-0"
          >
            {deletingBranding ? 'Resetting…' : 'Reset branding'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function SystemSettings() {
  const [tab, setTab] = useState<Tab>('General');
  const [config, setConfig] = useState<ConfigMap>({});
  const [formKey, setFormKey] = useState(0);
  const [brandingUnavailable, setBrandingUnavailable] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const flattenInto = (obj: Record<string, unknown>, out: ConfigMap, prefix = '') => {
      for (const [k, v] of Object.entries(obj)) {
        const key = prefix ? `${prefix}.${k}` : k;
        if (v !== null && typeof v === 'object') flattenInto(v as Record<string, unknown>, out, key);
        else out[key] = String(v ?? '');
      }
    };
    const flat: ConfigMap = {};
    getSystemBranding()
      .then((data) => {
        if (data && typeof data === 'object') {
          flattenInto(data as Record<string, unknown>, flat);
          setConfig({ ...flat });
          setFormKey((k) => k + 1);
          setBrandingUnavailable(false);
        }
      })
      .catch(() => { setBrandingUnavailable(true); });
  }, []);

  const BRANDING_KEYS = new Set<string>([
    'title', 'name', 'shortName', 'windowTitle', 'status', 'themeMode',
    'primaryColor', 'secondaryColor', 'accentColor', 'backgroundColor',
    'surfaceColor', 'textColor', 'mutedTextColor', 'borderColor',
    'successColor', 'warningColor', 'errorColor', 'primaryFont', 'secondaryFont',
    'tagline', 'description', 'homeUrl', 'supportEmail', 'supportUrl',
    'termsUrl', 'privacyUrl', 'docsUrl', 'twitterHandle',
  ]);

  const onSave = async () => {
    if (!formRef.current) return;
    const fd = new FormData(formRef.current);
    const raw: ConfigMap = {};
    fd.forEach((v, k) => { raw[k] = String(v); });
    const payload: ConfigMap = {};
    for (const [k, v] of Object.entries(raw)) {
      if (BRANDING_KEYS.has(k) && v.trim() !== '') payload[k] = v;
    }
    if (Object.keys(payload).length === 0) {
      if (brandingUnavailable) {
        toast.error('Settings cannot be saved — the platform configuration API is unavailable.');
      } else {
        toast.info('No changes to save. Enter a value in at least one field.');
      }
      return;
    }
    try {
      await updateSystemBranding(payload as SystemBrandingUpdatePayload);
      const label = tab === 'Branding' ? 'Branding settings' : tab === 'Email' ? 'Email settings' : tab === 'SMS' ? 'SMS settings' : 'Platform settings';
      toast.success(`${label} saved`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save settings');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Settings</h1>
          <p className="text-[14px] text-brand-gray-500">
            Configure platform settings and integrations
          </p>
        </div>
        {tab !== 'System Health' && tab !== 'Security' && tab !== 'Payments' && (
          <Button size="lg" className="h-[44px] px-6" onClick={onSave}>
            Save Changes
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-1 rounded-full bg-[#f6f8fb] p-1 text-[13px] w-fit">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'rounded-full px-5 py-2 transition-colors',
              tab === t
                ? 'bg-white font-medium text-brand-blue shadow-sm'
                : 'text-brand-gray-500'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {brandingUnavailable && tab !== 'Security' && tab !== 'System Health' && tab !== 'Payments' && (
        <div className="rounded-[10px] border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
          Platform configuration API is unavailable. Settings on this tab cannot be loaded or saved.
        </div>
      )}

      <form key={formKey} ref={formRef} onSubmit={(e) => e.preventDefault()}>
      {tab === 'General' && (
        <Section title="Platform Settings">
          <Field name="name" label="Platform Name" required placeholder="GoWorship" defaultValue={config['name'] ?? config['title']} />
          <Field name="supportEmail" label="Support Email" required placeholder="support@example.com" defaultValue={config['supportEmail']} />
          <Field name="homeUrl" label="Platform URL" required placeholder="https://go-worship.com" defaultValue={config['homeUrl']} />
          <Field name="tagline" label="Tagline" placeholder="Connecting churches worldwide" defaultValue={config['tagline']} />
        </Section>
      )}

      {tab === 'Payments' && <PaymentsPanel />}

      {tab === 'Email' && (
        <Section title="Email Provider">
          <Field name="emailService" label="Email Service" placeholder="Resend" defaultValue={config['emailService'] ?? config['email.service']} />
          <Field name="emailFrom" label="Default From Email" placeholder="noreply@example.com" defaultValue={config['emailFrom'] ?? config['email.from']} />
          <Field name="emailFromName" label="Default From Name" placeholder="Go Worship" defaultValue={config['emailFromName'] ?? config['email.fromName']} />
        </Section>
      )}

      {tab === 'SMS' && (
        <Section title="SMS Provider (Twilio)">
          <Field name="twilioAccountSid" label="Account SID" placeholder="ACxxxxxxxx" defaultValue={config['twilioAccountSid'] ?? config['sms.accountSid']} />
          <Field name="twilioAuthToken" label="Auth Token" placeholder="Enter auth token" defaultValue={config['twilioAuthToken'] ?? config['sms.authToken']} />
          <Field name="twilioPhone" label="Phone Number" placeholder="+1234567890" defaultValue={config['twilioPhone'] ?? config['sms.phone']} />
        </Section>
      )}

      {tab === 'Branding' && (
        <div className="flex flex-col gap-5">
          <Section title="Colours">
            <Field name="primaryColor" label="Primary Color" placeholder="#1a56db" defaultValue={config['primaryColor']} />
            <Field name="secondaryColor" label="Secondary Color" placeholder="#ffffff" defaultValue={config['secondaryColor']} />
            <Field name="accentColor" label="Accent Color" placeholder="#f59e0b" defaultValue={config['accentColor']} />
            <Field name="backgroundColor" label="Background Color" placeholder="#f8fafc" defaultValue={config['backgroundColor']} />
          </Section>
          <Section title="Typography">
            <Field name="primaryFont" label="Primary Font" placeholder="Inter" defaultValue={config['primaryFont']} />
            <Field name="secondaryFont" label="Secondary Font" placeholder="Georgia" defaultValue={config['secondaryFont']} />
            <Field name="shortName" label="Short Name" placeholder="GW" defaultValue={config['shortName']} />
            <Field name="windowTitle" label="Browser Tab Title" placeholder="GoWorship" defaultValue={config['windowTitle']} />
          </Section>
          <BrandingAssetsPanel />
        </div>
      )}
      </form>

      {tab === 'Security' && <SecurityPanel />}

      {tab === 'System Health' && <SystemHealthPanel />}
    </div>
  );
}
