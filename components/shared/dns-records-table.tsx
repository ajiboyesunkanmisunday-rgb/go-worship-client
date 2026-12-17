import type { CustomDomainDnsRecord } from '@/lib/api/tenant';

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
              <td className="font-mono break-all text-[#333]">{record.name}</td>
              <td className="font-mono break-all text-[#333]">{record.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
