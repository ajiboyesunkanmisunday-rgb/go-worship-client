'use client';

import { useState } from 'react';
import { Megaphone, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { sendSystemCommunication, getSystemCommunicationsSent } from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { RecipientList } from '@/components/system/recipient-list';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-NG', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function SystemAnnouncementsPage() {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { data: sent, failed, reload } = useLoad(getSystemCommunicationsSent);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) {
      toast.error('Subject and message are required.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await sendSystemCommunication({
        type: 'NOTIFICATION',
        announcement: true,
        audienceMode: 'ALL',
        subject: subject.trim(),
        body: body.trim(),
      });
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Announcement sent to all tenants.');
      setSubject('');
      setBody('');
      reload();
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
            Send platform-wide announcements to all tenants and administrators.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Compose */}
        <div className="rounded-[14px] bg-white p-6">
          <p className="text-[16px] font-bold">New Announcement</p>
          <form onSubmit={(e) => void handleSend(e)} className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">
                Subject <span className="text-[#eb0000]">*</span>
              </label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                className="h-10 rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="e.g. Platform Maintenance Notice"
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
          <p className="text-[16px] font-bold">Sent Announcements</p>
          <div className="mt-4 flex flex-col gap-3">
            {failed ? (
              <LoadError message="Sent announcements could not be loaded." onRetry={reload} />
            ) : !sent ? (
              <p className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
            ) : sent.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-brand-gray-500">
                No announcements sent yet.
              </p>
            ) : (
              sent.map((item) => {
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
                          {item.subject || '—'}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-brand-gray-500">
                          {item.createdAt && <span>{formatDate(item.createdAt)}</span>}
                          {item.totalRecipients !== undefined && (
                            <span>{item.totalRecipients} recipients</span>
                          )}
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
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => { setChallenge(null); reload(); }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}
