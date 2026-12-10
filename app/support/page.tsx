import Image from 'next/image';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { PublishedPage } from '@/components/shared/published-page';

export const metadata = {
  title: 'Support — GoWorship',
};

export default function SupportPage() {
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
            <Link href="/terms" className="hover:text-brand-blue transition-colors">Terms</Link>
            <Link href="/privacy" className="hover:text-brand-blue transition-colors">Privacy</Link>
          </nav>
        </div>
      </header>

      <article className="mx-auto max-w-4xl px-6 py-14">
        <PublishedPage
          slug="support"
          eyebrow="Help centre"
          title="How can we help?"
          unpublishedMessage="No help articles have been published yet. You can email our support team."
          centered
        />

        <div className="mx-auto mt-10 max-w-md">
          <ContactCard
            icon={<Mail className="size-6 text-brand-blue" />}
            title="Email support"
            description="Send us your question by email."
            action="support@go-worship.com"
            href="mailto:support@go-worship.com"
          />
        </div>
      </article>

      <footer className="border-t border-[#eee] py-8 text-center text-[13px] text-[#999]">
        <p>© {new Date().getFullYear()} GoWorship Ltd. All rights reserved.</p>
        <div className="mt-2 flex justify-center gap-4">
          <Link href="/terms" className="hover:text-brand-blue transition-colors">Terms and Conditions</Link>
          <Link href="/privacy" className="hover:text-brand-blue transition-colors">Privacy Notice</Link>
        </div>
      </footer>
    </main>
  );
}

function ContactCard({
  icon,
  title,
  description,
  action,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action: string;
  href: string;
}) {
  return (
    <div className="rounded-[16px] border border-[#eee] p-6">
      <div className="mb-4 flex size-12 items-center justify-center rounded-[12px] bg-[#f0f4ff]">
        {icon}
      </div>
      <h3 className="text-[17px] font-bold text-[#111]">{title}</h3>
      <p className="mt-2 text-[14px] text-[#666]">{description}</p>
      <a
        href={href}
        className="mt-4 inline-block text-[14px] font-medium text-brand-blue hover:underline"
      >
        {action}
      </a>
    </div>
  );
}
