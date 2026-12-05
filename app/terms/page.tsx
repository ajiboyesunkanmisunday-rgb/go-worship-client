import Image from 'next/image';
import Link from 'next/link';

export const metadata = {
  title: 'Terms and Conditions — GoWorship',
};

export default function TermsPage() {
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
            <Link href="/privacy" className="hover:text-brand-blue transition-colors">Privacy</Link>
            <Link href="/support" className="hover:text-brand-blue transition-colors">Support</Link>
          </nav>
        </div>
      </header>

      <article className="mx-auto max-w-4xl px-6 py-14">
        <div className="mb-10">
          <p className="text-[13px] font-medium uppercase tracking-wider text-brand-blue">Legal</p>
          <h1 className="mt-2 text-[36px] font-bold text-[#111] lg:text-[48px]">Terms and Conditions</h1>
          <p className="mt-3 text-[15px] text-[#777]">Last updated: 1 December 2026</p>
        </div>

        <div className="prose prose-slate max-w-none text-[15px] leading-relaxed text-[#333]">
          <p className="mb-6">
            Please read these Terms and Conditions carefully before using the GoWorship platform
            operated by GoWorship Ltd. By accessing or using the Service, you agree to be bound by
            these Terms.
          </p>

          <Section title="1. Definitions">
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Platform</strong> means the GoWorship web and mobile application and all related services.</li>
              <li><strong>Tenant</strong> means any church, ministry, or organisation that registers and manages a GoWorship account.</li>
              <li><strong>Member</strong> means an individual registered as a church member or attendee within a Tenant account.</li>
              <li><strong>Content</strong> means any text, images, audio, video, sermons, event details, or other material submitted through the Platform.</li>
            </ul>
          </Section>

          <Section title="2. Account Registration">
            <p>
              To access certain features of the Platform, Tenants and Members must register for an account.
              You agree to provide accurate, complete, and current information during registration and to
              keep this information up to date. You are responsible for maintaining the confidentiality of
              your login credentials and for all activities that occur under your account.
            </p>
            <p className="mt-3">
              GoWorship reserves the right to suspend or terminate any account that provides false
              information, violates these Terms, or engages in activity harmful to other users or the
              integrity of the Platform.
            </p>
          </Section>

          <Section title="3. Acceptable Use">
            <p>You agree not to use the Platform to:</p>
            <ul className="list-disc pl-5 mt-3 space-y-2">
              <li>Violate any applicable law or regulation.</li>
              <li>Transmit material that is defamatory, obscene, fraudulent, or otherwise objectionable.</li>
              <li>Interfere with or disrupt the integrity or performance of the Platform.</li>
              <li>Attempt to gain unauthorised access to any account, computer system, or network.</li>
              <li>Use the Platform to send unsolicited communications (spam).</li>
              <li>Collect or harvest personal data from other users without their consent.</li>
            </ul>
          </Section>

          <Section title="4. Payments and Giving">
            <p>
              GoWorship facilitates online giving, tithes, and other financial transactions on behalf of
              Tenants. All transactions are processed through third-party payment processors and are subject
              to the terms and privacy policies of those processors. GoWorship does not store payment card
              numbers on its servers.
            </p>
            <p className="mt-3">
              All donations and payments are voluntary and are made directly to the Tenant organisation.
              GoWorship acts as a technology facilitator only and is not responsible for the use of funds
              by any Tenant. Refund requests must be directed to the relevant Tenant.
            </p>
          </Section>

          <Section title="5. Content Ownership and Licence">
            <p>
              Tenants and Members retain ownership of all Content they submit to the Platform. By submitting
              Content, you grant GoWorship a non-exclusive, worldwide, royalty-free licence to store, display,
              and distribute that Content solely for the purpose of operating the Platform and providing the
              Service to you.
            </p>
            <p className="mt-3">
              GoWorship does not claim ownership of sermon recordings, music, images, or other media uploaded
              by Tenants. Tenants are solely responsible for ensuring they hold the necessary rights and
              licences for all Content they upload.
            </p>
          </Section>

          <Section title="6. Intellectual Property">
            <p>
              The GoWorship name, logo, software, and all Platform design elements are the intellectual
              property of GoWorship Ltd and are protected by applicable copyright, trademark, and other
              intellectual property laws. You may not copy, reproduce, modify, or distribute any part of the
              Platform without prior written consent from GoWorship Ltd.
            </p>
          </Section>

          <Section title="7. Availability and Uptime">
            <p>
              GoWorship aims to maintain platform availability at all times but does not guarantee
              uninterrupted access. The Platform may be unavailable due to scheduled maintenance, upgrades,
              or events beyond our reasonable control. We will provide advance notice of planned downtime
              where practicable.
            </p>
          </Section>

          <Section title="8. Limitation of Liability">
            <p>
              To the maximum extent permitted by applicable law, GoWorship Ltd shall not be liable for any
              indirect, incidental, special, consequential, or punitive damages arising out of or related to
              your use of the Platform, including but not limited to loss of data, loss of revenue, or loss
              of goodwill, even if GoWorship has been advised of the possibility of such damages.
            </p>
          </Section>

          <Section title="9. Termination">
            <p>
              Either party may terminate these Terms at any time. Tenants may cancel their account through
              the platform settings. GoWorship reserves the right to terminate or suspend any account
              immediately, without prior notice, for breach of these Terms or for any other reason we
              consider appropriate.
            </p>
          </Section>

          <Section title="10. Governing Law">
            <p>
              These Terms shall be governed by and construed in accordance with the laws of England and
              Wales. Any disputes arising under these Terms shall be subject to the exclusive jurisdiction
              of the courts of England and Wales.
            </p>
          </Section>

          <Section title="11. Changes to These Terms">
            <p>
              GoWorship may update these Terms from time to time. We will notify Tenants of material changes
              by email or by posting a prominent notice on the Platform. Continued use of the Platform after
              the effective date of any update constitutes acceptance of the revised Terms.
            </p>
          </Section>

          <Section title="12. Contact">
            <p>
              If you have any questions about these Terms, please contact us at:
            </p>
            <address className="mt-3 not-italic text-[14px] leading-relaxed text-[#555]">
              GoWorship Ltd<br />
              support@go-worship.com
            </address>
          </Section>
        </div>
      </article>

      <footer className="border-t border-[#eee] py-8 text-center text-[13px] text-[#999]">
        <p>© {new Date().getFullYear()} GoWorship Ltd. All rights reserved.</p>
        <div className="mt-2 flex justify-center gap-4">
          <Link href="/privacy" className="hover:text-brand-blue transition-colors">Privacy Notice</Link>
          <Link href="/support" className="hover:text-brand-blue transition-colors">Support</Link>
        </div>
      </footer>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-[20px] font-bold text-[#111]">{title}</h2>
      {children}
    </section>
  );
}
