import Image from 'next/image';
import Link from 'next/link';
import { PublishedPage } from '@/components/shared/published-page';

export const metadata = {
  title: 'Documentation — GoWorship',
};

export default function DocumentationPage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="sticky top-0 z-10 border-b border-[#eee] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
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
            <Link href="/terms" className="hover:text-brand-blue transition-colors">Terms</Link>
          </nav>
        </div>
      </header>

      <article className="mx-auto max-w-5xl px-6 py-14">
        <PublishedPage
          slug="docs"
          eyebrow="Help"
          title="Documentation"
          unpublishedMessage="Written guides are not available yet."
          centered
        />

        <div className="mt-10 rounded-[16px] bg-[#f0f4ff] p-8 text-center">
          <h2 className="text-[22px] font-bold text-[#111]">Need help?</h2>
          <p className="mt-2 text-[14px] text-[#666]">
            Our support team can answer questions about your account and your church portal.
          </p>
          <Link
            href="/support"
            className="mt-5 inline-flex h-[44px] items-center rounded-[10px] bg-brand-blue px-6 text-[14px] font-medium text-white transition-opacity hover:opacity-90"
          >
            Contact support
          </Link>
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
