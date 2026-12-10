import Image from 'next/image';
import Link from 'next/link';
import { Monitor } from 'lucide-react';
import { PublishedPage } from '@/components/shared/published-page';

export const metadata = {
  title: 'Downloads — GoWorship',
};

export default function DownloadsPage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="sticky top-0 z-10 border-b border-[#eee] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/">
            <Image
              src="/auth/infinity-blue.svg"
              alt="GoWorship"
              width={120}
              height={42}
              className="h-[42px] w-[120px] object-contain"
            />
          </Link>
          <nav className="flex items-center gap-6 text-[14px] text-[#555]">
            <Link href="/support" className="hover:text-brand-blue transition-colors">Support</Link>
            <Link href="/documentation" className="hover:text-brand-blue transition-colors">Docs</Link>
          </nav>
        </div>
      </header>

      <article className="mx-auto max-w-4xl px-6 py-14">
        <PublishedPage
          slug="downloads"
          eyebrow="Resources"
          title="Downloads"
          unpublishedMessage="No downloads have been published. GoWorship runs in your web browser, so there is nothing to install."
          centered
        />

        <div className="mx-auto mt-10 max-w-md rounded-[16px] border border-[#eee] p-8">
          <div className="mb-5 flex size-14 items-center justify-center rounded-[14px] bg-[#f0f4ff]">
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
      </article>

      <footer className="border-t border-[#eee] py-8 text-center text-[13px] text-[#999]">
        <p>© {new Date().getFullYear()} GoWorship Ltd. All rights reserved.</p>
        <div className="mt-2 flex justify-center gap-4">
          <Link href="/terms" className="hover:text-brand-blue transition-colors">Terms</Link>
          <Link href="/privacy" className="hover:text-brand-blue transition-colors">Privacy</Link>
          <Link href="/support" className="hover:text-brand-blue transition-colors">Support</Link>
        </div>
      </footer>
    </main>
  );
}
