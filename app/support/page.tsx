import { Mail } from 'lucide-react';
import { PublishedPage } from '@/components/shared/published-page';
import { PublicPageShell } from '@/components/church/public-page-shell';

export const metadata = {
  title: 'Support',
};

export default function SupportPage() {
  return (
    <PublicPageShell heading={{ eyebrow: 'Help centre', title: 'How can we help?' }}>
      <div className="mx-auto max-w-3xl">
        <PublishedPage
          slug="support"
          title="How can we help?"
          unpublishedMessage="No help articles have been published yet. You can email our support team."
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
      </div>
    </PublicPageShell>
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
    <div className="rounded-[16px] bg-white p-6 shadow-sm">
      <div className="mb-4 flex size-12 items-center justify-center rounded-[12px] bg-brand-blue/10">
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
