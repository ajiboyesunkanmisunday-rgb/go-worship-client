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
import { ListSkeleton } from '@/components/shared/list-skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import { Button } from '@/components/ui/button';
import { DraftNotice, useFormDraft } from '@/components/shared/use-form-draft';

export default function MinistryAnnouncementsPage() {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const formDraft = useFormDraft(
    'announcement:church',
    { subject, body },
    (value) => {
      setSubject(value.subject ?? '');
      setBody(value.body ?? '');
    }
  );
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
          <h1 className="text-page-title">Announcements</h1>
          <p className="mt-1 text-page-subtitle">
            Announcements are delivered inside Go Worship to everyone in your church.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        {/* Compose */}
        <div className="surface p-6">
          <SectionHeading>New announcement</SectionHeading>
          <form onSubmit={(e) => void handleSend(e)} className="mt-5 flex flex-col gap-4">
            <DraftNotice pending={formDraft.pending} onRestore={formDraft.restore} onDiscard={formDraft.discard} />
            <div className="flex flex-col gap-1.5">
              <label className="field-label">
                Subject <span className="text-[#eb0000]">*</span>
              </label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                maxLength={200}
                className="field-control"
                placeholder="e.g. Sunday Service Reminder"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="field-label">
                Message <span className="text-[#eb0000]">*</span>
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                maxLength={8000}
                rows={5}
                className="field-control resize-none"
                placeholder="Write your announcement here…"
              />
            </div>

            <Button
              type="submit"
              disabled={submitting || !subject.trim() || !body.trim()}
              className="self-end"
            >
              <Send className="size-4" />
              {submitting ? 'Sending…' : 'Send announcement'}
            </Button>
          </form>
        </div>

        {/* Sent history */}
        <div className="surface p-6">
          <SectionHeading>Sent announcements</SectionHeading>
          <div className="mt-4 flex flex-col gap-3">
            {sent.failed ? (
              <LoadError message="Sent announcements could not be loaded." onRetry={sent.reload} />
            ) : !announcements ? (
              <ListSkeleton />
            ) : announcements.length === 0 ? (
              <EmptyState title="No announcements sent yet" />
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
