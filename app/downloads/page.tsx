import Image from 'next/image';
import Link from 'next/link';
import { Download, Smartphone, Monitor } from 'lucide-react';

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
        <div className="mb-12 text-center">
          <p className="text-[13px] font-medium uppercase tracking-wider text-brand-blue">Resources</p>
          <h1 className="mt-2 text-[36px] font-bold text-[#111] lg:text-[48px]">Downloads</h1>
          <p className="mx-auto mt-4 max-w-xl text-[16px] text-[#777]">
            Access the GoWorship mobile app and downloadable resources for your church.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-[16px] border border-[#eee] p-8">
            <div className="mb-5 flex size-14 items-center justify-center rounded-[14px] bg-[#f0f4ff]">
              <Smartphone className="size-7 text-brand-blue" />
            </div>
            <h2 className="text-[22px] font-bold text-[#111]">Mobile app</h2>
            <p className="mt-2 text-[14px] text-[#666]">
              Access your church community, give online, watch sermons, and register for events —
              all from your phone.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <a
                href="#"
                className="flex h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[#111] text-[14px] font-medium text-white transition-opacity hover:opacity-80"
              >
                <Download className="size-4" />
                App Store (iOS)
              </a>
              <a
                href="#"
                className="flex h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[#ddd] text-[14px] font-medium text-[#111] transition-colors hover:bg-[#f5f5f5]"
              >
                <Download className="size-4" />
                Google Play (Android)
              </a>
            </div>
          </div>

          <div className="rounded-[16px] border border-[#eee] p-8">
            <div className="mb-5 flex size-14 items-center justify-center rounded-[14px] bg-[#f0f4ff]">
              <Monitor className="size-7 text-brand-blue" />
            </div>
            <h2 className="text-[22px] font-bold text-[#111]">Web platform</h2>
            <p className="mt-2 text-[14px] text-[#666]">
              The full GoWorship admin portal and member experience is available directly in your
              web browser — no download required.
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

        <div className="mt-10">
          <h2 className="mb-6 text-[22px] font-bold text-[#111]">Guides and templates</h2>
          <div className="divide-y divide-[#eee] rounded-[16px] border border-[#eee]">
            {[
              { name: 'Getting started guide (PDF)', size: '1.2 MB' },
              { name: 'Church member onboarding flyer (PDF)', size: '480 KB' },
              { name: 'Giving setup instructions (PDF)', size: '640 KB' },
              { name: 'Event registration guide (PDF)', size: '520 KB' },
            ].map((f) => (
              <div key={f.name} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="text-[14px] font-medium text-[#111]">{f.name}</p>
                  <p className="text-[12px] text-[#999]">{f.size}</p>
                </div>
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
                >
                  <Download className="size-3.5" />
                  Download
                </button>
              </div>
            ))}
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
