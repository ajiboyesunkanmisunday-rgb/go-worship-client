import { headers } from 'next/headers';
import Link from 'next/link';
import { MapPin, Phone, Mail, ExternalLink, Clock } from 'lucide-react';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';
import { PublicPageFrame } from '@/components/landing/public-page-frame';
import { ContactForm } from './contact-form';

export const metadata = {
  title: 'Contact',
};

export default async function ContactPage() {
  const hdrs = await headers();
  const upstream = resolveUpstreamFromHeaders(hdrs);
  const context = await fetchSiteContext(upstream);

  const branding = context?.branding;
  const address = branding?.publicAddress;
  const phone = branding?.publicPhone;
  const publicEmail = branding?.publicEmail;
  const hasContactDetails = Boolean(address || phone || publicEmail);
  // Without a site context it is unknown whether any details were published.
  const detailsPending = Boolean(context) && !hasContactDetails;

  return (
    <PublicPageFrame
      context={context}
      heading={{
        eyebrow: 'Say hello',
        title: 'Contact us',
        description:
          context?.contextType === 'TENANT'
            ? 'Ask a question, request prayer or tell us you are coming.'
            : 'Ask us a question and we will get back to you.',
      }}
    >
        {context?.contextType === 'TENANT' && (
          <div className="mb-10 flex flex-wrap gap-3 text-[13px] font-semibold">
            <Link href="/events" className="rounded-full bg-brand-blue px-5 py-2.5 text-white hover:opacity-90">
              Explore upcoming events
            </Link>
            <Link href="/live" className="rounded-full border border-brand-blue px-5 py-2.5 text-brand-blue hover:bg-brand-blue/10">
              Join online
            </Link>
          </div>
        )}

        <div className={hasContactDetails || detailsPending ? 'grid gap-10 lg:grid-cols-[320px_1fr]' : 'max-w-2xl'}>
          {detailsPending && (
            <div>
              <ContactCard
                icon={<Clock className="size-5 text-brand-blue" />}
                title="Contact details coming soon"
                content="No address, phone number or email has been published yet."
                action={
                  <Link href="/support" className="text-[13px] font-medium text-brand-blue hover:underline">
                    Visit support
                  </Link>
                }
              />
            </div>
          )}
          {hasContactDetails && (
            <div className="flex flex-col gap-5">
              {address && (
                <ContactCard
                  icon={<MapPin className="size-5 text-brand-blue" />}
                  title="Our address"
                  content={address}
                  action={
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(address)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
                    >
                      Get directions
                      <ExternalLink className="size-3" />
                    </a>
                  }
                />
              )}
              {phone && (
                <ContactCard
                  icon={<Phone className="size-5 text-brand-blue" />}
                  title="Call the church"
                  action={
                    <a
                      href={`tel:${phone}`}
                      className="text-[13px] font-medium text-brand-blue hover:underline"
                    >
                      {phone}
                    </a>
                  }
                />
              )}
              {publicEmail && (
                <ContactCard
                  icon={<Mail className="size-5 text-brand-blue" />}
                  title="Email our team"
                  label="DROP US A LINE"
                  action={
                    <a
                      href={`mailto:${publicEmail}`}
                      className="text-[13px] font-medium text-brand-blue hover:underline break-all"
                    >
                      {publicEmail}
                    </a>
                  }
                />
              )}
            </div>
          )}

          <div className="rounded-[20px] bg-white p-8 shadow-sm">
            {context?.enquiriesEnabled === false ? (
              <>
                <h2 className="text-[28px] font-bold -tracking-[0.02em] text-[#111]">
                  Online messages are switched off
                </h2>
                <p className="mt-2 text-[14px] leading-relaxed text-brand-gray-500">
                  {hasContactDetails ? 'Please use the contact details on this page.' : 'Please check back later.'}
                </p>
              </>
            ) : (
              <ContactForm />
            )}
          </div>
        </div>
    </PublicPageFrame>
  );
}

function ContactCard({
  icon,
  title,
  label,
  content,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  label?: string;
  content?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-[16px] border border-[#eee] bg-white p-6">
      <div className="mb-4 flex size-11 items-center justify-center rounded-[12px] bg-brand-blue/10">
        {icon}
      </div>
      {label && (
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-brand-gray-400">
          {label}
        </p>
      )}
      <h3 className="text-[16px] font-bold text-[#111]">{title}</h3>
      {content && (
        <p className="mt-1.5 text-[14px] leading-relaxed text-brand-gray-500">{content}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
