import Image from 'next/image';
import Link from 'next/link';

export const metadata = {
  title: 'Privacy Notice — GoWorship',
};

export default function PrivacyPage() {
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
            <Link href="/support" className="hover:text-brand-blue transition-colors">Support</Link>
          </nav>
        </div>
      </header>

      <article className="mx-auto max-w-4xl px-6 py-14">
        <div className="mb-10">
          <p className="text-[13px] font-medium uppercase tracking-wider text-brand-blue">Legal</p>
          <h1 className="mt-2 text-[36px] font-bold text-[#111] lg:text-[48px]">Privacy Notice</h1>
          <p className="mt-3 text-[15px] text-[#777]">Last updated: 1 December 2026</p>
        </div>

        <div className="text-[15px] leading-relaxed text-[#333]">
          <p className="mb-6">
            GoWorship Ltd (&ldquo;GoWorship&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) is committed to protecting
            your personal data. This Privacy Notice explains what personal data we collect,
            how we use it, and your rights under applicable data protection laws.
          </p>

          <Section title="1. Data Controller">
            <p>
              GoWorship Ltd is the data controller for personal data processed through this Platform.
              Contact us at <a href="mailto:privacy@go-worship.com" className="text-brand-blue hover:underline">privacy@go-worship.com</a> for
              any data protection enquiries.
            </p>
          </Section>

          <Section title="2. Personal Data We Collect">
            <p>We collect the following categories of personal data:</p>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li><strong>Account information:</strong> name, email address, phone number, password (hashed).</li>
              <li><strong>Profile information:</strong> church affiliation, role, profile photo.</li>
              <li><strong>Transaction data:</strong> giving records, payment references (no card numbers stored by us).</li>
              <li><strong>Communication data:</strong> messages sent through the Platform, support enquiries.</li>
              <li><strong>Usage data:</strong> pages visited, features used, device type, browser, IP address.</li>
              <li><strong>Event and attendance data:</strong> event registrations, check-ins.</li>
            </ul>
          </Section>

          <Section title="3. How We Use Your Data">
            <p>We process your personal data for the following purposes:</p>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li>Providing and operating the Platform.</li>
              <li>Processing giving transactions and issuing acknowledgements.</li>
              <li>Sending service notifications, receipts, and updates.</li>
              <li>Enabling church administrators to manage their communities.</li>
              <li>Improving platform features and user experience.</li>
              <li>Complying with legal obligations.</li>
              <li>Detecting and preventing fraud or misuse.</li>
            </ul>
          </Section>

          <Section title="4. Legal Basis for Processing">
            <p>We rely on the following legal bases:</p>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li><strong>Contract:</strong> processing necessary to fulfil our agreement with you.</li>
              <li><strong>Legitimate interests:</strong> platform security, fraud prevention, service improvement.</li>
              <li><strong>Legal obligation:</strong> complying with applicable laws and regulations.</li>
              <li><strong>Consent:</strong> where you have given specific consent (e.g. marketing communications).</li>
            </ul>
          </Section>

          <Section title="5. Data Sharing">
            <p>We share personal data with:</p>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li><strong>Payment processors:</strong> to facilitate transactions (e.g. LeadRemit).</li>
              <li><strong>Cloud infrastructure providers:</strong> for hosting and storage.</li>
              <li><strong>Communication providers:</strong> for email and SMS delivery.</li>
              <li><strong>Church administrators (Tenants):</strong> who manage the accounts of their members.</li>
            </ul>
            <p className="mt-3">We do not sell personal data to third parties.</p>
          </Section>

          <Section title="6. Data Retention">
            <p>
              We retain personal data for as long as necessary to provide the Service and comply with
              legal obligations. Account data is retained for the duration of your account plus
              seven years for financial record-keeping purposes. You may request deletion at any time
              (see Section 8).
            </p>
          </Section>

          <Section title="7. Security">
            <p>
              We implement appropriate technical and organisational measures to protect your personal data,
              including encryption in transit (TLS), hashed passwords, role-based access controls, and
              regular security reviews.
            </p>
          </Section>

          <Section title="8. Your Rights">
            <p>Under applicable data protection law, you have the right to:</p>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li><strong>Access:</strong> request a copy of your personal data.</li>
              <li><strong>Rectification:</strong> correct inaccurate or incomplete data.</li>
              <li><strong>Erasure:</strong> request deletion of your data where no legal basis remains.</li>
              <li><strong>Restriction:</strong> ask us to limit how we process your data.</li>
              <li><strong>Portability:</strong> receive your data in a structured, machine-readable format.</li>
              <li><strong>Objection:</strong> object to processing based on legitimate interests.</li>
            </ul>
            <p className="mt-3">
              To exercise any right, contact us at <a href="mailto:privacy@go-worship.com" className="text-brand-blue hover:underline">privacy@go-worship.com</a>.
              We will respond within 30 days.
            </p>
          </Section>

          <Section title="9. Cookies">
            <p>
              We use strictly necessary cookies to maintain your session and authentication state.
              We do not use third-party tracking or advertising cookies. You can clear cookies through
              your browser settings; doing so will log you out of the Platform.
            </p>
          </Section>

          <Section title="10. Changes to This Notice">
            <p>
              We may update this Privacy Notice periodically. We will notify you of material changes
              by email or by posting a notice on the Platform. The updated notice takes effect on the
              date shown at the top of the page.
            </p>
          </Section>

          <Section title="11. Contact and Complaints">
            <p>
              For data protection enquiries, contact us at <a href="mailto:privacy@go-worship.com" className="text-brand-blue hover:underline">privacy@go-worship.com</a>.
            </p>
            <p className="mt-3">
              You also have the right to lodge a complaint with your local data protection supervisory
              authority if you believe we have not complied with applicable law.
            </p>
          </Section>
        </div>
      </article>

      <footer className="border-t border-[#eee] py-8 text-center text-[13px] text-[#999]">
        <p>© {new Date().getFullYear()} GoWorship Ltd. All rights reserved.</p>
        <div className="mt-2 flex justify-center gap-4">
          <Link href="/terms" className="hover:text-brand-blue transition-colors">Terms and Conditions</Link>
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
