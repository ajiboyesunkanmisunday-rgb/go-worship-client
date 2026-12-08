'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import {
  getSystemCommunicationsSent,
  getSystemCommunicationRecipients,
} from '@/lib/api/system';
import { toast } from 'sonner';
import * as Dialog from '@radix-ui/react-dialog';

type SentBatch = {
  id: string;
  subject: string;
  type: string;
  channels: string[];
  sentAt: string;
  status: string;
  recipientCount: number;
  delivered: number;
  read: number;
  failed: number;
};

function parseSent(data: unknown): SentBatch[] {
  type R = Record<string, unknown>;
  let arr: R[] = [];
  if (Array.isArray(data)) arr = data as R[];
  else if (data && typeof data === 'object') {
    const d = data as R;
    for (const k of ['content', 'data', 'items', 'results', 'batches']) {
      if (Array.isArray(d[k])) { arr = d[k] as R[]; break; }
    }
  }
  return arr.map((b) => ({
    id: String(b['id'] ?? b['batchId'] ?? b['broadcastId'] ?? ''),
    subject: String(b['subject'] ?? b['title'] ?? b['name'] ?? b['message'] ?? ''),
    type: String(b['type'] ?? b['channel'] ?? b['broadcastType'] ?? b['notificationType'] ?? '—'),
    channels: Array.isArray(b['channels']) ? (b['channels'] as string[]) : [],
    sentAt: String(b['sentAt'] ?? b['createdAt'] ?? b['dispatchedAt'] ?? b['scheduledAt'] ?? ''),
    status: String(b['status'] ?? b['deliveryStatus'] ?? b['broadcastStatus'] ?? 'SENT'),
    recipientCount: Number(b['recipientCount'] ?? b['recipients'] ?? b['totalRecipients'] ?? b['total'] ?? (Array.isArray(b['recipientIds']) ? (b['recipientIds'] as unknown[]).length : 0)),
    delivered: Number(b['delivered'] ?? b['deliveredCount'] ?? b['totalDelivered'] ?? b['successCount'] ?? 0),
    read: Number(b['read'] ?? b['readCount'] ?? b['openCount'] ?? b['totalRead'] ?? b['totalOpened'] ?? 0),
    failed: Number(b['failed'] ?? b['failedCount'] ?? b['bounced'] ?? b['totalFailed'] ?? b['errorCount'] ?? 0),
  })).filter((b) => b.id);
}

export default function SystemCommunicationsSentPage() {
  const [sent, setSent] = useState<SentBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [recipientsModal, setRecipientsModal] = useState<{ batchId: string; subject: string } | null>(null);
  const [recipients, setRecipients] = useState<unknown[]>([]);
  const [recipientsLoading, setRecipientsLoading] = useState(false);

  useEffect(() => {
    getSystemCommunicationsSent(0, 50)
      .then((data) => { setSent(parseSent(data)); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const openRecipients = (batch: SentBatch) => {
    setRecipientsModal({ batchId: batch.id, subject: batch.subject });
    setRecipients([]);
    setRecipientsLoading(true);
    getSystemCommunicationRecipients(batch.id)
      .then((arr) => setRecipients(arr))
      .catch(() => toast.error('Could not load recipients.'))
      .finally(() => setRecipientsLoading(false));
  };

  const fmtDate = (s: string) => {
    if (!s || s === 'undefined') return '—';
    const d = new Date(s);
    return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Sent broadcasts</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          History of all system-wide broadcasts sent to tenants.
        </p>
      </div>

      <div className="rounded-[14px] bg-white overflow-hidden">
        {loading ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : sent.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No broadcasts sent yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[11px] font-semibold uppercase tracking-wide text-[#999]">
                  <th className="px-6 pb-3 pt-5">Subject</th>
                  <th className="pb-3 pr-4 pt-5">Type</th>
                  <th className="pb-3 pr-4 pt-5">Recipients</th>
                  <th className="pb-3 pr-4 pt-5">Delivered</th>
                  <th className="pb-3 pr-4 pt-5">Read</th>
                  <th className="pb-3 pr-4 pt-5">Failed</th>
                  <th className="pb-3 pr-4 pt-5">Status</th>
                  <th className="pb-3 pr-6 pt-5">Sent</th>
                </tr>
              </thead>
              <tbody>
                {sent.map((b) => (
                  <tr
                    key={b.id}
                    className="border-t border-[#f2f2f2] hover:bg-[#fafafa] cursor-pointer"
                    onClick={() => openRecipients(b)}
                  >
                    <td className="px-6 py-4">
                      <span className="block font-medium text-[#1a1a1a]">{b.subject || '—'}</span>
                    </td>
                    <td className="py-4 pr-4">
                      <span className="rounded-full bg-[#e9f0ff] px-2.5 py-0.5 text-[11px] font-medium text-brand-blue">
                        {b.type !== '—' ? b.type : b.channels.length > 0 ? b.channels.join(', ') : '—'}
                      </span>
                    </td>
                    <td className="py-4 pr-4 text-brand-gray-500">{b.recipientCount}</td>
                    <td className="py-4 pr-4 text-brand-gray-500">{b.delivered}</td>
                    <td className="py-4 pr-4 text-brand-gray-500">{b.read}</td>
                    <td className="py-4 pr-4 text-[#eb0000]">{b.failed}</td>
                    <td className="py-4 pr-4">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                        /sent|delivered|success|completed/i.test(b.status)
                          ? 'bg-[#e7f7ee] text-[#34a853]'
                          : /fail|error|bounced/i.test(b.status)
                          ? 'bg-[#fde8e8] text-[#eb0000]'
                          : 'bg-[#f0f4ff] text-brand-blue'
                      }`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="py-4 pr-6 text-[12px] text-brand-gray-500">{fmtDate(b.sentAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog.Root open={!!recipientsModal} onOpenChange={(v) => { if (!v) setRecipientsModal(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[500px] max-h-[70vh] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[16px] bg-white flex flex-col">
            <div className="flex items-center justify-between p-6 pb-4 border-b border-[#eee]">
              <div>
                <Dialog.Title className="text-[18px] font-bold">Recipients</Dialog.Title>
                {recipientsModal && (
                  <p className="text-[12px] text-brand-gray-500 mt-0.5">{recipientsModal.subject}</p>
                )}
              </div>
              <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]">
                <X className="size-4" />
              </Dialog.Close>
            </div>
            <div className="overflow-y-auto px-6 pb-6 pt-4">
              {recipientsLoading ? (
                <p className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
              ) : recipients.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-brand-gray-500">No recipients found</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {recipients.map((r, i) => {
                    const rec = r as Record<string, unknown>;
                    const name = String(rec['name'] ?? rec['orgName'] ?? rec['tenantName'] ?? '');
                    const email = String(rec['email'] ?? rec['adminEmail'] ?? '');
                    return (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-[8px] bg-[#f8f8f8] px-3 py-2.5"
                      >
                        <span className="text-[13px] font-medium">{name || `Tenant ${i + 1}`}</span>
                        {email && (
                          <span className="text-[12px] text-brand-gray-500">{email}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
