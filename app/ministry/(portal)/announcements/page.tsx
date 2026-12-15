'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { useState } from 'react';
import { Megaphone, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { sendTenantCommunication, getTenantCommunicationsSent } from '@/lib/api/tenant';
import { RecipientList } from '@/components/ministry/recipient-list';
import { useStepUp } from '@/components/ministry/use-step-up';
import { formatDate } from '@/components/sermon-admin/content';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import { toast } from 'sonner';

export default function MinistryAnnouncementsPage() {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const sent = useLoad(getTenantCommunicationsSent);
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const announcements = sent.data?.filter((b) => b.type === 'NOTIFICATION');

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) {
      toast.error('Subject and message are required.');
      return;
    }
    setSubmitting(true);
    try {
      await runWithStepUp(
        () => sendTenantCommunication({
          type: 'NOTIFICATION',
          audienceMode: 'ALL',
          subject: subject.trim(),
          body: body.trim(),
          announcement: true,
        }),
        () => {
          toast.success('Announcement sent.');
          setSubject('');
          setBody('');
          sent.reload();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Megaphone className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Announcements</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Announcements are delivered inside Go Worship to everyone in your church.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        {/* Compose */}
        <div className="rounded-[14px] bg-white p-6">
          <SectionHeading>New Announcement</SectionHeading>
          <form onSubmit={(e) => void handleSend(e)} className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">
                Subject <span className="text-[#eb0000]">*</span>
              </label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                maxLength={200}
                className="h-10 rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="e.g. Sunday Service Reminder"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">
                Message <span className="text-[#eb0000]">*</span>
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                maxLength={8000}
                rows={5}
                className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Write your announcement here…"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !subject.trim() || !body.trim()}
              className="flex h-10 items-center justify-center gap-2 self-end rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
            >
              <Send className="size-4" />
              {submitting ? 'Sending…' : 'Send Announcement'}
            </button>
          </form>
        </div>

        {/* Sent history */}
        <div className="rounded-[14px] bg-white p-6">
          <SectionHeading>Sent Announcements</SectionHeading>
          <div className="mt-4 flex flex-col gap-3">
            {sent.failed ? (
              <LoadError message="Sent announcements could not be loaded." onRetry={sent.reload} />
            ) : !announcements ? (
              <p role="status" className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
            ) : announcements.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-brand-gray-500">No announcements sent yet.</p>
            ) : (
              announcements.map((item) => {
                const isOpen = expanded === item.batchId;
                return (
                  <div key={item.batchId} className="rounded-[10px] border border-[#f0f0f0]">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpanded(isOpen ? null : item.batchId)}
                      className="flex w-full items-start justify-between gap-2 p-4 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-[#1a1a1a]">
                          {item.subject || '(no subject)'}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-brand-gray-500">
                          {item.createdAt && <span>{formatDate(item.createdAt)}</span>}
                          {item.totalRecipients !== undefined && <span>{item.totalRecipients} recipients</span>}
                        </div>
                      </div>
                      {isOpen
                        ? <ChevronUp className="mt-0.5 size-4 shrink-0 text-brand-gray-400" />
                        : <ChevronDown className="mt-0.5 size-4 shrink-0 text-brand-gray-400" />
                      }
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#f5f5f5] px-4 pb-4 pt-3">
                        <RecipientList batchId={item.batchId} />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
      {stepUpDialog}
    </div>
  );
}
