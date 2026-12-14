'use client';

import { useState } from 'react';
import { Send, Users, X } from 'lucide-react';
import {
  sendSystemCommunication,
  getSystemCommunicationsSent,
  getSystemCommunicationTargets,
} from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { RecipientList } from '@/components/system/recipient-list';
import { MessageExtras } from '@/components/shared/message-extras';
import { platformAudience, PLATFORM_AUDIENCES, type PlatformAudience } from '@/lib/message-audience';
import { messageExtras } from '@/lib/notification-link';
import { toast } from 'sonner';
import * as Dialog from '@radix-ui/react-dialog';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';

type Target = { id?: string; name?: string; type?: string; label?: string };

export default function SystemCommunicationPage() {
  const { data: sent, failed: sentFailed, reload: reloadSent } = useLoad(getSystemCommunicationsSent);
  const targetList = useLoad(getSystemCommunicationTargets);
  const targets = (targetList.data ?? []) as Target[];
  const [commType, setCommType] = useState<'NOTIFICATION' | 'MESSAGE' | 'CHAT'>('NOTIFICATION');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [audience, setAudience] = useState<PlatformAudience>('');
  const [linkError, setLinkError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [recipientsModal, setRecipientsModal] = useState<{ batchId: string; subject: string } | null>(null);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) {
      toast.error('Subject and message are required.');
      return;
    }
    const form = e.currentTarget as HTMLFormElement;
    const extras = messageExtras(new FormData(form));
    setLinkError(extras.error);
    if (extras.error) return;
    setSubmitting(true);
    try {
      const result = await sendSystemCommunication({
        type: commType,
        ...platformAudience(audience, tenantId),
        ...extras,
        subject: subject.trim(),
        body: body.trim(),
      });
      if (isStepUpChallenge(result)) { setChallenge(result); return; }
      toast.success('Communication sent.');
      setSubject(''); setBody(''); setTenantId(''); setAudience('');
      form.reset();
      reloadSent();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Send className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Send notification</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">Send platform-wide notifications to tenants</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        {/* Compose */}
        <div className="rounded-[14px] bg-white p-6">
          <p className="text-[16px] font-bold">New Message</p>
          <form onSubmit={(e) => void handleSend(e)} className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Subject <span className="text-[#eb0000]">*</span></label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Message subject"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Type</label>
              <select
                value={commType}
                onChange={(e) => setCommType(e.target.value as typeof commType)}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue bg-white"
              >
                <option value="NOTIFICATION">Notification</option>
                <option value="MESSAGE">Message</option>
                <option value="CHAT">Chat</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="message-group" className="text-[13px] font-medium">Who receives it</label>
              <select
                id="message-group"
                value={audience}
                onChange={(e) => setAudience(e.target.value as PlatformAudience)}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue bg-white"
              >
                {PLATFORM_AUDIENCES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="message-tenant" className="text-[13px] font-medium">Tenant</label>
              <select
                id="message-tenant"
                disabled={audience === 'platform-staff'}
                value={audience === 'platform-staff' ? '' : tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue bg-white"
              >
                <option value="">All tenants</option>
                {targets.map((t, i) => (
                  <option key={t.id ?? i} value={String(t.id ?? '')}>
                    {t.label ?? t.name ?? String(t.id ?? '')}
                  </option>
                ))}
              </select>
              {targetList.failed && (
                <LoadError
                  message="The tenant list could not be loaded, so a single tenant cannot be chosen."
                  onRetry={targetList.reload}
                />
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Message <span className="text-[#eb0000]">*</span></label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                rows={5}
                className="rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue resize-none"
                placeholder="Write your message…"
              />
            </div>

            <MessageExtras error={linkError} />

            <button
              type="submit"
              disabled={submitting || !subject.trim() || !body.trim()}
              className="flex h-[44px] items-center justify-center gap-2 rounded-[8px] bg-brand-blue text-[13px] font-medium text-white disabled:opacity-50"
            >
              <Send className="size-4" />
              {submitting ? 'Sending…' : 'Send Message'}
            </button>
          </form>
        </div>

        {/* Sent history */}
        <div className="rounded-[14px] bg-white p-6">
          <p className="text-[16px] font-bold">Sent Messages</p>
          <div className="mt-4 flex flex-col gap-3">
            {sentFailed ? (
              <LoadError message="Sent messages could not be loaded." onRetry={reloadSent} />
            ) : !sent ? (
              <p className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
            ) : sent.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-brand-gray-500">No messages sent yet</p>
            ) : (
              sent.map((b) => (
                <div key={b.batchId} className="rounded-[10px] border border-[#f0f0f0] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-medium text-[#333] leading-snug">{b.subject || '—'}</p>
                    <button
                      type="button"
                      onClick={() => setRecipientsModal({ batchId: b.batchId, subject: b.subject ?? '' })}
                      title="View recipients"
                      aria-label="View recipients"
                      className="shrink-0 text-brand-gray-500 hover:text-brand-blue"
                    >
                      <Users className="size-4" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-brand-gray-500">
                    {b.createdAt && (
                      <span>{new Date(b.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    )}
                    {b.totalRecipients !== undefined && <span>{b.totalRecipients} recipients</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recipients modal */}
      <Dialog.Root open={!!recipientsModal} onOpenChange={(v) => { if (!v) setRecipientsModal(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[500px] max-h-[70vh] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[16px] bg-white flex flex-col">
            <div className="flex items-center justify-between p-6 pb-4 border-b border-[#eee]">
              <div>
                <Dialog.Title className="text-[18px] font-bold">Recipients</Dialog.Title>
                {recipientsModal && <p className="text-[12px] text-brand-gray-500 mt-0.5">{recipientsModal.subject}</p>}
              </div>
              <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]">
                <X className="size-4" />
              </Dialog.Close>
            </div>
            <div className="overflow-y-auto px-6 pb-6 pt-4">
              {recipientsModal && <RecipientList batchId={recipientsModal.batchId} />}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => { setChallenge(null); reloadSent(); }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}
