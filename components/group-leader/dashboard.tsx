'use client';

import { StatCard } from '@/components/ministry/shared';
import { ClipboardList, Plus, SquareCheckBig } from 'lucide-react';
import { MemberList, QuickAccessCard } from './shared';
import { useState, useEffect } from 'react';
import { getTenantMembers, getTenantBranding } from '@/lib/api/tenant';
import { getUnifiedDashboard } from '@/lib/api/dashboard';
import { metricValue } from '@/lib/api/dashboard-metrics';
import { useLoad } from '@/lib/api/use-load';
import { getProfile } from '@/lib/api/auth';
import { LoadError } from '@/components/shared/load-error';
import { SectionBlock } from '@/components/shared/section-block';

const GREEN_ICON =
  'flex size-10 items-center justify-center rounded-full bg-[#22a45d] text-white';

const loadOperations = () => getUnifiedDashboard('LAST_30_DAYS', 'USD', 'TENANT_OPERATIONS');

export function QuickAccess() {
  return (
    <div className="rounded-[14px] bg-white p-5">
      <h2 className="text-[16px] font-bold">Quick Access</h2>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <QuickAccessCard
          href="/group-leader/groups/create"
          title="Create Group"
          subtitle="Click here to create group"
          icon={
            <span className={GREEN_ICON}>
              <Plus className="size-5" />
            </span>
          }
        />
        <QuickAccessCard
          href="/group-leader/members"
          title="View Member List"
          subtitle="Click here to view member"
          icon={
            <span className={GREEN_ICON}>
              <SquareCheckBig className="size-5" />
            </span>
          }
        />
        <QuickAccessCard
          href="/group-leader/engagement"
          title="Engagement Metrics"
          subtitle="Click here to view engagement"
          icon={
            <span className={GREEN_ICON}>
              <ClipboardList className="size-5" />
            </span>
          }
        />
      </div>
    </div>
  );
}

export function GroupLeaderDashboard() {
  const members = useLoad(getTenantMembers);
  const summary = useLoad(loadOperations);
  const [userName, setUserName] = useState('');
  const [orgName, setOrgName] = useState('');

  useEffect(() => {
    getProfile().then((p) => {
      const name = [p.firstName, p.lastName].filter(Boolean).join(' ');
      if (name) setUserName(name);
    }).catch(() => {});
    getTenantBranding().then((b) => {
      if (b.organizationName) setOrgName(b.organizationName);
    }).catch(() => {});
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr_1.3fr]">
        {/* Hello card */}
        <div className="relative overflow-hidden rounded-[14px] bg-white p-6">
          <h1 className="text-[28px] font-bold lg:text-[32px]">Hello{userName ? `, ${userName}` : ''} 👋</h1>
          <p className="mt-2 max-w-[300px] text-[14px] text-brand-gray-500">
            Welcome to the {orgName || 'Go Worship'} platform
          </p>
          <span className="pointer-events-none absolute -right-10 top-8 size-[220px] rounded-full border-[6px] border-[#e7f7ee]" />
          <span className="pointer-events-none absolute right-16 top-24 size-[140px] rounded-full border-[6px] border-[#d4f0df]" />
        </div>

        <QuickAccess />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Groups" value="—" variant="blue" subtitle="Not available yet" />
        <StatCard title="Total Member" value={members.data ? String(members.data.length) : '—'} variant="white" />
        <StatCard title="New Members" value={metricValue(summary.data, 'NEW_USERS')} variant="white" />
        <StatCard title="Recent Attendance" value={metricValue(summary.data, 'ATTENDANCE_RECORDS')} variant="white" />
      </div>

      {summary.failed && <LoadError message="The dashboard figures could not be loaded." onRetry={summary.reload} />}
      {summary.data && summary.data.rawSections.length > 0 && (
        <div className="flex flex-col gap-6">
          {summary.data.rawSections.map((section) => (
            <SectionBlock key={section.type} section={section} accentColor="#22a45d" />
          ))}
        </div>
      )}

      <MemberList members={members} limit={5} />
    </div>
  );
}
