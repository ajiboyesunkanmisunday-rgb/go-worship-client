import { ContributionHistory } from '@/components/shared/contribution-history';

export default async function MemberContributionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ContributionHistory memberId={id} />;
}
