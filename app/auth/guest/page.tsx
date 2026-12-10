import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { CalendarDays, CirclePlay, Mail, Radio } from 'lucide-react';
import { PublicPageShell } from '@/components/church/public-page-shell';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';

export const metadata = { title: 'Visit as a guest — Go Worship' };

const PLACES = [
  { href: '/sermons', label: 'Sermons', summary: 'Watch or listen to published messages.', icon: CirclePlay },
  { href: '/live', label: 'Live services', summary: 'Join a service or watch a replay.', icon: Radio },
  { href: '/events', label: 'Events', summary: 'See what is coming up.', icon: CalendarDays },
  { href: '/contact', label: 'Contact us', summary: 'Send the church a message.', icon: Mail },
];

// The API gives guests no sign-in, so a guest visit is the church's public pages.
export default async function GuestPage() {
  const context = await fetchSiteContext(resolveUpstreamFromHeaders(await headers()));
  if (context?.contextType !== 'TENANT') redirect('/auth/login');

  return (
    <PublicPageShell>
      <h1 className="text-[26px] font-bold lg:text-[32px]">Welcome, guest</h1>
      <p className="mt-1 text-[14px] text-brand-gray-500">You can look around without an account.</p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {PLACES.map((place) => (
          <li key={place.href}>
            <Link
              href={place.href}
              className="flex h-full items-start gap-3 rounded-[14px] bg-white p-5 transition-colors hover:bg-[#f4f7ff]"
            >
              <place.icon className="mt-0.5 size-5 shrink-0 text-brand-blue" />
              <span>
                <span className="block text-[15px] font-semibold">{place.label}</span>
                <span className="mt-1 block text-[13px] text-brand-gray-500">{place.summary}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-[14px]">
        To register for events,{' '}
        <Link href="/auth/signup" className="font-semibold text-brand-blue hover:underline">
          create an account
        </Link>
        .
      </p>
    </PublicPageShell>
  );
}
