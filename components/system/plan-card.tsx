/** One billing plan, as drawn on the Plans & Billing board (Figma 723:30814). */
import Link from 'next/link';
import { SquarePen } from 'lucide-react';
import type { SystemBillingPlan } from '@/lib/api/system';
import { planCycle, planLimits, planPrice } from '@/lib/plan-view';
import { cn } from '@/lib/utils';

const BADGE = 'rounded-full px-2 py-0.5 text-[11px]';

export function PlanCard({ plan, mostUsed }: { plan: SystemBillingPlan; mostUsed: boolean }) {
  const id = String(plan.id ?? plan.planId ?? plan.code);
  const features = Array.isArray(plan.features) ? plan.features : [];
  const limits = planLimits(plan);

  return (
    <article
      className={cn('flex min-w-0 flex-col rounded-[21px] p-4 sm:p-5', mostUsed ? 'text-white' : 'bg-[#f6f6f6] text-[#434343]')}
      style={
        mostUsed
          ? { backgroundImage: 'linear-gradient(-51deg, var(--brand-blue) 4%, color-mix(in srgb, var(--brand-blue) 65%, white) 128%)' }
          : undefined
      }
    >
      <div className="flex min-h-[180px] flex-col gap-4 rounded-[21px] bg-white p-5 text-black sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="rounded-full border border-[#d9d9d9] bg-[#f6f6f6] px-4 py-1.5 text-[12px] font-medium">{plan.name}</h2>
          {mostUsed && <span className={cn(BADGE, 'bg-brand-blue text-white')}>Most used</span>}
        </div>
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-[38px] leading-none">{planPrice(plan.price, plan.currency)}</span>
          <span className="text-[13px] font-light">{planCycle(plan.billingCycle)}</span>
        </p>
        {plan.description && <p className="text-[13px] text-[#717171]">{plan.description}</p>}
        <p className="mt-auto flex flex-wrap gap-2">
          <span className={cn(BADGE, plan.active !== false ? 'bg-[#eafaf0] text-[#1c7c46]' : 'bg-[#f2f2f2] text-brand-gray-500')}>
            {plan.active !== false ? 'Active' : 'Inactive'}
          </span>
          <span className={cn(BADGE, plan.publicPlan ? 'bg-brand-blue/10 text-brand-blue' : 'bg-[#f2f2f2] text-brand-gray-500')}>
            {plan.publicPlan ? 'Public' : 'Private'}
          </span>
        </p>
      </div>

      <div className="flex flex-1 flex-col px-3 pt-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-card-title">{features.length > 0 ? 'Features You’ll Love:' : 'What’s included:'}</h3>
          <Link
            href={`/system/plans/${encodeURIComponent(id)}/edit`}
            aria-label={`Edit ${plan.name}`}
            title="Edit plan"
            className="icon-stack size-[54px] shrink-0 rounded-full bg-white text-[#333] hover:text-brand-blue"
          >
            <SquarePen aria-hidden="true" className="size-5" />
            <span className="icon-label">Edit</span>
          </Link>
        </div>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-[12px]">
          {(features.length > 0 ? features : limits).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {features.length > 0 && (
          <p className={cn('mt-6 border-t pt-4 text-[12px]', mostUsed ? 'border-white/60' : 'border-[#bdbdbd]')}>
            {limits.join(' • ')}
          </p>
        )}
      </div>
    </article>
  );
}
