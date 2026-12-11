import Link from 'next/link';
import { PublishedPage } from '@/components/shared/published-page';
import { PublicPageShell } from '@/components/church/public-page-shell';

export const metadata = {
  title: 'Documentation',
};

export default function DocumentationPage() {
  return (
    <PublicPageShell heading={{ eyebrow: 'Help', title: 'Documentation' }}>
      <div className="mx-auto max-w-3xl">
        <PublishedPage
          slug="docs"
          title="Documentation"
          unpublishedMessage="Written guides are not available yet."
        />

        <div className="mt-10 rounded-[16px] bg-brand-blue/10 p-8 text-center">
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
      </div>
    </PublicPageShell>
  );
}
