'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { Button } from '@/components/ui/button';
import {
  activateSystemTenant,
  suspendSystemTenant,
  type SystemTenant,
  type TenantActionResponse,
} from '@/lib/api/system';
import { tenantLifecycleActions, type TenantLifecycleAction } from '@/lib/tenant-lifecycle';

const COPY = {
  suspend: { label: 'Suspend', done: 'Tenant suspended.' },
  activate: { label: 'Activate', done: 'Tenant activated.' },
} satisfies Record<TenantLifecycleAction, { label: string; done: string }>;

/** Suspend and activate for one tenant. `onChanged` runs once the API has applied a change. */
export function TenantLifecycle({ tenant, onChanged }: { tenant: SystemTenant; onChanged(): void }) {
  const [confirming, setConfirming] = useState<TenantLifecycleAction | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  async function run(action: TenantLifecycleAction) {
    setConfirming(null);
    setBusy(true);
    try {
      await runWithStepUp<TenantActionResponse>(
        () =>
          action === 'suspend'
            ? suspendSystemTenant(tenant.id, reason.trim())
            : activateSystemTenant(tenant.id),
        (result) => {
          if (result?.ok === false) {
            toast.error(result.message ?? 'The tenant could not be changed.');
            return;
          }
          toast.success(COPY[action].done);
          setReason('');
          onChanged();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : `${COPY[action].label} failed.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-wrap justify-end gap-2">
      {tenantLifecycleActions(tenant.slug, tenant.status).map((action) => (
        <Button
          key={action}
          variant="outline"
          disabled={busy}
          className={action === 'suspend' ? 'text-[#eb0000]' : undefined}
          onClick={() => setConfirming(action)}
        >
          {COPY[action].label}
        </Button>
      ))}
      <ConfirmModal
        open={confirming !== null}
        onOpenChange={(open) => { if (!open) setConfirming(null); }}
        description={
          confirming === 'suspend'
            ? `${tenant.name} will be marked Suspended until it is activated again.`
            : `${tenant.name} will be marked Active.`
        }
        onConfirm={() => { if (confirming) void run(confirming); }}
      >
        {confirming === 'suspend' && (
          <label className="flex w-full flex-col gap-1.5 text-[13px] font-medium">
            Reason (optional)
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={200}
              className="h-[42px] rounded-[8px] border border-[#ddd] px-3 font-normal outline-none focus:border-brand-blue"
            />
          </label>
        )}
      </ConfirmModal>
      {stepUpDialog}
    </div>
  );
}
