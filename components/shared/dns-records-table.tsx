'use client';

import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import type { CustomDomainDnsRecord } from '@/lib/api/tenant';

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success('Copied.');
  } catch {
    toast.error('Could not copy. Select the text and copy it yourself.');
  }
}

function Copyable({ text, label }: { text: string; label: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="min-w-0 break-all font-mono text-[#333]">{text}</span>
      <button
        type="button"
        onClick={() => void copy(text)}
        aria-label={label}
        className="icon-stack shrink-0 text-brand-gray-500 hover:text-black"
      >
        <Copy aria-hidden="true" className="size-3.5" />
        <span className="icon-label">Copy</span>
      </button>
    </div>
  );
}

/** The records a domain owner adds at their DNS provider. */
export function DnsRecordsTable({ records }: { records: CustomDomainDnsRecord[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="grid-table min-w-[500px]">
        <thead>
          <tr>
            <th>Type</th>
            <th>Name</th>
            <th>Value</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record, i) => (
            <tr key={i} >
              <td>
                <span className="rounded-[4px] bg-[#f4f4f4] px-2 py-0.5 font-mono text-[11px]">{record.type}</span>
              </td>
              <td>
                <Copyable text={record.name} label={`Copy the name of the ${record.type} record`} />
              </td>
              <td>
                <Copyable text={record.value} label={`Copy the value of the ${record.type} record`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
