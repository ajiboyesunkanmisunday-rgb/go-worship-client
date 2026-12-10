import { toast } from 'sonner';
import {
  publishTenantSeries,
  publishTenantSermon,
  unpublishTenantSeries,
  unpublishTenantSermon,
} from '@/lib/api/tenant';

export type PublicationStatus = 'Published' | 'Draft' | 'Unknown';

export const PUBLICATION_STATUSES: PublicationStatus[] = ['Published', 'Draft'];

export function publicationStatus(record: { published?: boolean; status?: string }): PublicationStatus {
  if (record.published === true) return 'Published';
  if (record.published === false) return 'Draft';
  const status = record.status?.toUpperCase();
  if (status === 'PUBLISHED') return 'Published';
  if (status === 'DRAFT') return 'Draft';
  return 'Unknown';
}

export function formatDate(iso?: string): string {
  const date = new Date(iso ?? '');
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const PUBLICATION_ACTIONS = {
  Sermon: { publish: publishTenantSermon, unpublish: unpublishTenantSermon },
  Series: { publish: publishTenantSeries, unpublish: unpublishTenantSeries },
};

/** Publishes or unpublishes a record and reports the outcome. Resolves to false when the API refuses. */
export async function togglePublication(
  kind: keyof typeof PUBLICATION_ACTIONS,
  id: string,
  status: PublicationStatus
): Promise<boolean> {
  const action = status === 'Published' ? 'unpublish' : 'publish';
  try {
    await PUBLICATION_ACTIONS[kind][action](id);
  } catch (err) {
    toast.error(err instanceof Error ? err.message : `Could not ${action} the ${kind.toLowerCase()}.`);
    return false;
  }
  toast.success(`${kind} ${action}ed.`);
  return true;
}
