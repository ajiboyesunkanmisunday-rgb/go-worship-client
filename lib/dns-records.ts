import type { CustomDomainDnsRecord } from './api/tenant';

/**
 * The DNS records in a provisioning response, for a church created with its own
 * domain. A church on a hosted address has none.
 */
export function provisionedDnsRecords(response: unknown): CustomDomainDnsRecord[] {
  const records = (response as { data?: { customDomain?: { requiredDnsRecords?: unknown } } } | null | undefined)
    ?.data?.customDomain?.requiredDnsRecords;
  if (!Array.isArray(records)) return [];
  return records.filter(
    (record): record is CustomDomainDnsRecord =>
      typeof record?.type === 'string' && typeof record.name === 'string' && typeof record.value === 'string'
  );
}
