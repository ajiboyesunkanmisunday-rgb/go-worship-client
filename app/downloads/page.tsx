import Link from 'next/link';
import { Monitor } from 'lucide-react';
import { PublishedPage } from '@/components/shared/published-page';
import { PublicPageShell } from '@/components/church/public-page-shell';

export const metadata = {
  title: 'Downloads',
};

export default function DownloadsPage() {
  return (
    <PublicPageShell heading={{ eyebrow: 'Resources', title: 'Downloads' }}>
      <div className="mx-auto max-w-3xl">
        <PublishedPage
          slug="downloads"
          title="Downloads"
          unpublishedMessage="No downloads have been published. GoWorship runs in your web browser, so there is nothing to install."
        />

        <div className="mx-auto mt-10 max-w-md rounded-[16px] bg-white p-8 shadow-sm">
          <div className="mb-5 flex size-14 items-center justify-center rounded-[14px] bg-brand-blue/10">
            <Monitor className="size-7 text-brand-blue" />
          </div>
          <h2 className="text-[22px] font-bold text-[#111]">Web platform</h2>
          <p className="mt-2 text-[14px] text-[#666]">
            Church staff and members sign in from a phone or a computer.
          </p>
          <div className="mt-6">
            <Link
              href="/auth/login"
              className="flex h-[44px] items-center justify-center gap-2 rounded-[10px] bg-brand-blue text-[14px] font-medium text-white transition-opacity hover:opacity-90"
            >
              Sign in to your account
            </Link>
          </div>
        </div>
      </div>
    </PublicPageShell>
  );
}
