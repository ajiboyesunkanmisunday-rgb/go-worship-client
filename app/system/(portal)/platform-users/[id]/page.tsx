'use client';

import { useParams } from 'next/navigation';
import { PlatformUserDetail } from '@/components/system/platform-user-detail';

export default function SystemPlatformUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <PlatformUserDetail id={id} />;
}
