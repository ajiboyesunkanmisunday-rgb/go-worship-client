import type { CustomDomainDnsRecord } from '@/lib/api/tenant';

/** The records a domain owner adds at their DNS provider. */
export function DnsRecordsTable({ records }: { records: CustomDomainDnsRecord[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[500px] border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-[#f0f0f0] text-left text-[12px] font-medium text-brand-gray-500">
            <th className="py-2 pr-4">Type</th>
            <th className="py-2 pr-4">Name</th>
            <th className="py-2">Value</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record, i) => (
            <tr key={i} className="border-b border-[#f9f9f9]">
              <td className="py-3 pr-4">
                <span className="rounded-[4px] bg-[#f4f4f4] px-2 py-0.5 font-mono text-[11px]">{record.type}</span>
              </td>
              <td className="py-3 pr-4 font-mono text-[12px] break-all text-[#333]">{record.name}</td>
              <td className="py-3 font-mono text-[12px] break-all text-[#333]">{record.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
