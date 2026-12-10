import { toast } from 'sonner';
import type { GeneratedDocument } from '@/lib/api/tenant';

/** Offers the stored file of an invoice or receipt, or says that there is none. */
export function offerDocument(generated: GeneratedDocument, label: string) {
  const url = generated.file?.url ?? '';
  if (!/^https?:\/\//i.test(url)) {
    toast.error(`${label} has no file to download yet.`);
    return;
  }
  toast.success(`${label} is ready.`, {
    duration: 15000,
    action: { label: 'Open', onClick: () => window.open(url, '_blank', 'noopener,noreferrer') },
  });
}
