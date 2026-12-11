import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { DnsRecordsTable } from '@/components/shared/dns-records-table';
import type { CustomDomainDnsRecord } from '@/lib/api/tenant';

/** What a new church needs next: its own sign-in address and any DNS records to add. */
export function ChurchRegistered({
  host,
  ownDomain,
  records,
}: {
  host: string;
  ownDomain: boolean;
  records: CustomDomainDnsRecord[];
}) {
  const signIn = `https://${host}/ministry/login`;
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[24px] font-bold">Your church is registered</h1>
        <p className="mt-2 text-[14px] text-brand-gray-500">Check your email for the next steps.</p>
      </div>
      {ownDomain && records.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[14px] font-medium">Add these records where your domain is managed</p>
          <DnsRecordsTable records={records} />
        </div>
      )}
      <div className="rounded-[10px] bg-[#f6f8fb] p-4 text-[14px]">
        <p className="font-medium">Your sign-in address</p>
        <a href={signIn} className="break-all text-brand-blue hover:underline">{signIn}</a>
        <p className="mt-2 text-[13px] text-brand-gray-500">
          {ownDomain
            ? 'It opens once your domain records have been checked.'
            : 'A new address is not ready straight away. If it does not open, contact support.'}
        </p>
      </div>
      <Button asChild size="lg" variant="outline" className="h-[52px] w-full">
        <Link href="/support">Contact support</Link>
      </Button>
    </div>
  );
}
