'use client';

import { ExternalLink } from 'lucide-react';
import { getTenantMerchantAccountMode, type MerchantAccount } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { gatewayModeSummary } from '@/lib/gateway-mode';
import { codeLabel } from '@/lib/utils';

const STATUS: Record<string, string> = {
  NOT_STARTED: 'Not started',
  IN_PROGRESS: 'In progress',
  PENDING_VERIFICATION: 'Waiting for review',
  REQUIRES_ACTION: 'Needs your attention',
  COMPLETED: 'Completed',
  SUSPENDED: 'Suspended',
};

const PROVIDERS: Record<string, string> = { LEADREMIT_PAY: 'LeadRemit Pay', STRIPE: 'Stripe', PAYPAL: 'PayPal' };

const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' }) : undefined);

/** Where a church's online giving setup stands, and what is still needed. */
export function MerchantAccountStatus({ account }: { account: MerchantAccount }) {
  const application = account.applicationUrl?.startsWith('https://') ? account.applicationUrl : undefined;
  const explanation = account.reviewReason || account.normalizedMessage;
  const mode = useLoad(getTenantMerchantAccountMode);
  const gateway = gatewayModeSummary(mode.data, account.environment);
  const checking = mode.loading ? 'Checking…' : undefined;
  const rows = [
    ['Setup', account.status ? STATUS[account.status] ?? codeLabel(account.status) : undefined],
    ['Online giving', account.donationsEnabled ? 'Accepting gifts' : 'Not accepting gifts yet'],
    ['Payment provider', account.gatewayType ? PROVIDERS[account.gatewayType] ?? codeLabel(account.gatewayType) : undefined],
    ['Mode', account.environment ? (account.environment === 'PRODUCTION' ? 'Live payments' : 'Test payments') : undefined],
    ['Gateway account', checking ?? gateway.account],
    ['Gateway test mode', checking ?? gateway.testMode],
    ['Gateway checked', gateway.checkedAt && new Date(gateway.checkedAt).toLocaleString()],
    ['Started', day(account.startedAt)],
    ['Submitted', day(account.submittedAt)],
    ['Reviewed', day(account.reviewedAt)],
    ['Completed', day(account.completedAt)],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <div className="flex flex-col gap-4 text-[13px]">
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-[11px] text-brand-gray-500">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {explanation && <p className="rounded-[8px] bg-[#fff4e5] px-3 py-2 text-[#8a4b00]">{explanation}</p>}
      {gateway.mismatch && (
        <p className="rounded-[8px] bg-[#fff4e5] px-3 py-2 text-[#8a4b00]">
          The gateway&apos;s test mode does not match your payment mode. Contact your system administrator.
        </p>
      )}
      {!!account.readinessIssues?.length && (
        <div>
          <p className="font-medium">Still needed before you can take payments</p>
          <ul className="mt-1 list-disc pl-5 text-brand-gray-500">
            {account.readinessIssues.map((issue) => (
              <li key={issue}>{/^[A-Z0-9_]+$/.test(issue) ? codeLabel(issue) : issue}</li>
            ))}
          </ul>
        </div>
      )}
      {application && (
        <a
          href={application}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 self-start font-medium text-brand-blue hover:underline"
        >
          Open application
          <ExternalLink aria-hidden="true" className="size-3.5" />
        </a>
      )}
    </div>
  );
}
