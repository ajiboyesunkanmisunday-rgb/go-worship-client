'use client';

import { useRouter } from 'next/navigation';
import { RecordDialog } from '@/components/shared/popup';

/** Closing returns to the page the pop-up was opened from. */
export function RouteDialog({ title, size, children }: { title: string; size?: 'medium' | 'large'; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <RecordDialog title={title} size={size} onClose={() => router.back()}>
      {children}
    </RecordDialog>
  );
}
