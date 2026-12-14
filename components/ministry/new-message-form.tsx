'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { SheetPage } from '@/components/ui/sheet-page';
import { LoadError } from '@/components/shared/load-error';
import { MessageExtras } from '@/components/shared/message-extras';
import { messageExtras } from '@/lib/notification-link';
import { churchMessageType } from '@/lib/message-audience';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import {
  sendTenantCommunication,
  getTenantCommunicationTargets,
  type CommunicationPayload,
} from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { toast } from 'sonner';

function Field({
  label,
  children,
  error,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[13px] font-medium text-[#333]">{label}</label>
      {children}
      {error && <p className="text-[12px] text-destructive">{error}</p>}
    </div>
  );
}

const GROUPS: Record<string, Pick<CommunicationPayload, 'audienceMode' | 'audienceGroups'>> = {
  everyone: { audienceMode: 'ALL' },
  members: { audienceMode: 'GROUP', audienceGroups: ['CUSTOMER'] },
  guests: { audienceMode: 'GROUP', audienceGroups: ['GUEST'] },
};

/**
 * Communication → New Message compose slide-over.
 *
 * NOTE: there is no located Figma frame for this compose form. Node 649:38992
 * ("Communication (New message)") is the LIST page; the design of this form has
 * not been confirmed. Flagged in docs/design-audit.md for the designer.
 */
export function NewMessageForm() {
  const router = useRouter();
  const back = '/ministry/communication';
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const targets = useLoad(getTenantCommunicationTargets);
  const [submitting, setSubmitting] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const subject = String(fd.get('title') ?? '').trim();
    const recipient = String(fd.get('recipients') ?? '');
    const body = String(fd.get('body') ?? '').trim();
    const errors: Record<string, string> = {};
    if (!subject) errors.title = 'Title is required';
    if (!recipient) errors.recipients = 'Please select recipients';
    if (!body) errors.body = 'Message is required';
    const extras = messageExtras(fd);
    if (extras.error) errors.link = extras.error;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const audience: Pick<CommunicationPayload, 'audienceMode' | 'audienceGroups' | 'recipientUserIds'> =
      GROUPS[recipient] ?? { audienceMode: 'INDIVIDUAL', recipientUserIds: [recipient.replace(/^user:/, '')] };
    setSubmitting(true);
    try {
      await runWithStepUp(
        () => sendTenantCommunication({ type: churchMessageType(extras.announcement), subject, body, ...audience, ...extras }),
        () => {
          toast.success('Message sent.');
          router.push(back);
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send the message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink={back}
      title="New Message"
    >
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <div className="text-center">
          <h1 className="text-[24px] font-bold">New Message</h1>
          <p className="mt-1 text-[13px] text-brand-gray-500">
            The message is delivered inside Go Worship as soon as you send it. To send by email or
            SMS, or at a later time, use{' '}
            <Link href="/ministry/notification-campaigns" className="text-brand-blue">
              notification campaigns
            </Link>
            .
          </p>
        </div>

        <form className="flex flex-col gap-5" onSubmit={onSubmit}>
          <Field label={<>Title&#42;</>} error={fieldErrors.title}>
            <Input name="title" maxLength={200} className="h-[48px]" placeholder="Enter message title" />
          </Field>

          <Field label={<>Recipients&#42;</>} error={fieldErrors.recipients}>
            <NativeSelect name="recipients" className="h-[48px]" defaultValue="">
              <NativeSelectOption value="">Select recipients</NativeSelectOption>
              <NativeSelectOption value="everyone">Everyone</NativeSelectOption>
              <NativeSelectOption value="members">All members</NativeSelectOption>
              <NativeSelectOption value="guests">All guests</NativeSelectOption>
              {targets.data?.map((t) => (
                <NativeSelectOption key={t.id} value={`user:${t.id}`}>
                  {t.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {targets.failed && (
              <LoadError message="Individual people could not be loaded." onRetry={targets.reload} />
            )}
          </Field>

          <Field label={<>Message&#42;</>} error={fieldErrors.body}>
            <Textarea
              name="body"
              maxLength={8000}
              className="min-h-[140px]"
              placeholder="Write your message..."
            />
          </Field>

          <MessageExtras error={fieldErrors.link} announcementNote="It is then sent as a notification instead of a message." />

          <Button size="lg" type="submit" className="mt-1 h-[52px] w-full" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send Message'}
          </Button>
          <Button asChild size="lg" variant="outline" className="h-[52px] w-full">
            <button type="button" onClick={() => router.push(back)}>
              Cancel
            </button>
          </Button>
        </form>
      </div>
      {stepUpDialog}
    </SheetPage>
  );
}
