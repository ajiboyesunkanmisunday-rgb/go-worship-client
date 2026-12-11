import { MemberOnly } from '@/components/shared/member-only';

export default function MemberHomeLayout({ children }: { children: React.ReactNode }) {
  return <MemberOnly title="This home page is for church members">{children}</MemberOnly>;
}
