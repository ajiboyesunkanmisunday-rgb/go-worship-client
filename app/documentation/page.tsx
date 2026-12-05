import Image from 'next/image';
import Link from 'next/link';
import { Users, CalendarDays, Heart, BookOpen, Mic2, Settings } from 'lucide-react';

export const metadata = {
  title: 'Documentation — GoWorship',
};

const GUIDES = [
  {
    icon: <Users className="size-5 text-brand-blue" />,
    title: 'Member management',
    description: 'Invite, organise, and manage church members. Set up groups, assign roles, and track attendance.',
    href: '#',
  },
  {
    icon: <Heart className="size-5 text-brand-blue" />,
    title: 'Online giving',
    description: 'Set up tithes, offerings, and project funds. View giving history and generate reports.',
    href: '#',
  },
  {
    icon: <CalendarDays className="size-5 text-brand-blue" />,
    title: 'Events',
    description: 'Create and promote church events. Manage registrations, tickets, and check-in.',
    href: '#',
  },
  {
    icon: <Mic2 className="size-5 text-brand-blue" />,
    title: 'Sermons and media',
    description: 'Upload sermon recordings and resources. Organise by series, speaker, and date.',
    href: '#',
  },
  {
    icon: <BookOpen className="size-5 text-brand-blue" />,
    title: 'Groups',
    description: 'Create life groups, home cells, and ministry teams. Manage leaders and members.',
    href: '#',
  },
  {
    icon: <Settings className="size-5 text-brand-blue" />,
    title: 'Admin settings',
    description: 'Configure branding, domains, payment gateways, communication preferences, and security.',
    href: '#',
  },
];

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
        <div className="mb-12 text-center">
          <p className="text-[13px] font-medium uppercase tracking-wider text-brand-blue">Guides</p>
          <h1 className="mt-2 text-[36px] font-bold text-[#111] lg:text-[48px]">Documentation</h1>
          <p className="mx-auto mt-4 max-w-xl text-[16px] text-[#777]">
            Everything you need to get the most from GoWorship. Guides for church administrators,
            members, and platform operators.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((g) => (
            <a
              key={g.title}
              href={g.href}
              className="group flex flex-col gap-4 rounded-[16px] border border-[#eee] p-6 transition-shadow hover:shadow-md"
            >
              <div className="flex size-10 items-center justify-center rounded-[10px] bg-[#f0f4ff]">
                {g.icon}
              </div>
              <div>
                <h2 className="text-[16px] font-bold text-[#111] group-hover:text-brand-blue transition-colors">
                  {g.title}
                </h2>
                <p className="mt-1 text-[13px] text-[#666]">{g.description}</p>
              </div>
            </a>
          ))}
        </div>

        <div className="mt-14 rounded-[16px] bg-[#f0f4ff] p-8 text-center">
          <h2 className="text-[22px] font-bold text-[#111]">Need help?</h2>
          <p className="mt-2 text-[14px] text-[#666]">
            Our support team is available Monday to Friday, 9am–5pm GMT.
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
