import Image from 'next/image';
import Link from 'next/link';
import { Mail, MessageSquare, BookOpen, Phone } from 'lucide-react';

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
        <div className="mb-10 text-center">
          <p className="text-[13px] font-medium uppercase tracking-wider text-brand-blue">Help centre</p>
          <h1 className="mt-2 text-[36px] font-bold text-[#111] lg:text-[48px]">How can we help?</h1>
          <p className="mx-auto mt-4 max-w-xl text-[16px] text-[#777]">
            Get in touch with our support team or browse the resources below to find answers
            to your questions.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <ContactCard
            icon={<Mail className="size-6 text-brand-blue" />}
            title="Email support"
            description="Send us an email and we will respond within one business day."
            action="support@go-worship.com"
            href="mailto:support@go-worship.com"
          />
          <ContactCard
            icon={<MessageSquare className="size-6 text-brand-blue" />}
            title="Live chat"
            description="Chat with our support team during business hours (Mon–Fri, 9am–5pm GMT)."
            action="Start a chat"
            href="#"
          />
          <ContactCard
            icon={<BookOpen className="size-6 text-brand-blue" />}
            title="Documentation"
            description="Guides and tutorials covering every feature of the platform."
            action="Browse docs"
            href="/documentation"
          />
          <ContactCard
            icon={<Phone className="size-6 text-brand-blue" />}
            title="Phone support"
            description="Available for Enterprise tenants. Contact your account manager for the number."
            action="Enterprise plans"
            href="mailto:enterprise@go-worship.com"
          />
        </div>

        <div className="mt-14">
          <h2 className="mb-6 text-[24px] font-bold text-[#111]">Frequently asked questions</h2>
          <div className="divide-y divide-[#eee]">
            <Faq question="How do I add members to my church account?">
              Go to <strong>Members → Invite members</strong> in your tenant admin portal and enter
              the email addresses you would like to invite. Members will receive a registration link
              by email.
            </Faq>
            <Faq question="How does online giving work?">
              GoWorship integrates with payment processors to accept giving by card or bank transfer.
              Donations are routed directly to the bank account linked to your tenant. Contact your
              church administrator for giving setup details.
            </Faq>
            <Faq question="Can I upload sermon recordings?">
              Yes. Navigate to <strong>Sermons → Upload sermon</strong> in your sermon admin portal.
              Supported formats include MP4, MP3, and AAC. File size limit is 2 GB per upload.
            </Faq>
            <Faq question="How do I reset my password?">
              Click <strong>Forgot Password</strong> on the sign-in page. Enter your registered email
              address and follow the link sent to your inbox. Reset links expire after 60 minutes.
            </Faq>
            <Faq question="Who do I contact about a billing issue?">
              For subscription or billing queries, email <a href="mailto:billing@go-worship.com" className="text-brand-blue hover:underline">billing@go-worship.com</a>.
              Include your tenant name and account email in the message.
            </Faq>
            <Faq question="Is my data secure?">
              Yes. All data is encrypted in transit using TLS and at rest using AES-256. We undergo
              regular security reviews and comply with applicable data protection regulations.
              See our <Link href="/privacy" className="text-brand-blue hover:underline">Privacy Notice</Link> for
              full details.
            </Faq>
          </div>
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

function Faq({ question, children }: { question: string; children: React.ReactNode }) {
  return (
    <div className="py-5">
      <h3 className="text-[16px] font-semibold text-[#111]">{question}</h3>
      <p className="mt-2 text-[14px] text-[#555]">{children}</p>
    </div>
  );
}
