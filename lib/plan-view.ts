/** How a billing plan is written on its card. */

const CYCLE_NOUNS: Record<string, string> = {
  WEEKLY: 'week',
  MONTHLY: 'month',
  QUARTERLY: 'quarter',
  YEARLY: 'year',
};

export function planPrice(amount: number | undefined, currency: string | undefined): string {
  if (amount === undefined || amount === null) return '—';
  const digits = Number.isInteger(amount) ? 0 : 2;
  const options = { minimumFractionDigits: digits, maximumFractionDigits: 2 };
  if (!currency) return amount.toLocaleString('en-US', options);
  return new Intl.NumberFormat('en-US', { ...options, style: 'currency', currency }).format(amount);
}

/** "/ month" and the like, or the cycle in words when it is not a fixed period. */
export function planCycle(cycle: string | undefined): string {
  if (!cycle) return '';
  const noun = CYCLE_NOUNS[cycle.toUpperCase()];
  return noun ? `/ ${noun}` : cycle.toLowerCase().replaceAll('_', '-');
}

const counted = (limit: number | null | undefined, one: string) =>
  limit === null || limit === undefined
    ? `Unlimited ${one}${one.endsWith('s') ? 'es' : 's'}`
    : `${limit.toLocaleString('en-US')} ${limit === 1 ? one : `${one}${one.endsWith('s') ? 'es' : 's'}`}`;

/** The limits of a plan; an empty limit means there is none. */
export function planLimits(plan: { maxUsers?: number | null; maxCampuses?: number | null; trialPeriodDays?: number }) {
  const limits = [counted(plan.maxUsers, 'user'), counted(plan.maxCampuses, 'campus')];
  if (plan.trialPeriodDays) limits.push(`${plan.trialPeriodDays}-day free trial`);
  return limits;
}

/** The plan most subscriptions are on, or undefined when there are none. */
export function mostUsedPlan(subscriptions: { planId?: string }[]): string | undefined {
  const counts = new Map<string, number>();
  for (const { planId } of subscriptions) {
    if (planId) counts.set(planId, (counts.get(planId) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}
