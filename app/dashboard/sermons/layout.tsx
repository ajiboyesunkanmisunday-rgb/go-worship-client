import { MemberOnly } from '@/components/shared/member-only';

export default function SermonsLayout({ children }: { children: React.ReactNode }) {
  return <MemberOnly title="Sermons are for church members">{children}</MemberOnly>;
}
