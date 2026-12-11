import { MemberOnly } from '@/components/shared/member-only';

export default function GivingLayout({ children }: { children: React.ReactNode }) {
  return <MemberOnly title="Giving is for church members">{children}</MemberOnly>;
}
