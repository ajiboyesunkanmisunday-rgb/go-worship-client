'use client';

import { MinistryDashboard } from '@/components/ministry/dashboard';
import { StaffOverview } from '@/components/ministry/staff-overview';
import { getSessionRoles } from '@/lib/api/auth';
import { useLoad } from '@/lib/api/use-load';
import { isChurchStaff } from '@/lib/church-access';

export default function MinistryDashboardPage() {
  const roles = useLoad(getSessionRoles);
  if (roles.loading) return <p role="status" className="text-[13px] text-brand-gray-500">Loading…</p>;
  // The API gives staff no dashboard figures, so they get links to their own pages instead.
  return roles.data && isChurchStaff(roles.data) ? <StaffOverview roles={roles.data} /> : <MinistryDashboard />;
}
