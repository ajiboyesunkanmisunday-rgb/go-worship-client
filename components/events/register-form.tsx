'use client';

import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { SheetPage } from '../ui/sheet-page';
import { Button } from '../ui/button';
import { FormAlert } from '../ui/form-alert';
import { registerForEvent } from '@/lib/api/customer';
import { EventsLoadError } from './events-load-error';
import { findMemberEvent, formatEventTime, useMemberEvents } from './use-member-events';

export function RegisterForm() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { state, reload } = useMemberEvents();
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');

  const event = state.status === 'ready' ? findMemberEvent(state, id) : undefined;
  const isPast = state.status === 'ready' && state.past.some((e) => e.id === id);

  async function register() {
    setSubmitting(true);
    setError('');
    try {
      await registerForEvent(id);
      setConfirmed(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your registration could not be completed.');
    } finally {
      setSubmitting(false);
    }
  }

  let content;
  if (state.status === 'loading') {
    content = <p role="status" className="text-center text-[14px] text-brand-gray-400">Loading event…</p>;
  } else if (state.status === 'failed') {
    content = <EventsLoadError unavailable={state.unavailable} onRetry={reload} />;
  } else if (!event || isPast) {
    content = <p className="text-center text-[14px] text-brand-gray-500">This event is not open for registration.</p>;
  } else if (confirmed) {
    content = <FormAlert variant="success">Your registration is confirmed.</FormAlert>;
  } else if (event.registered) {
    content = <p className="text-center text-[14px] text-brand-gray-500">You are already registered for this event.</p>;
  } else if (!event.registrationRequired) {
    content = <p className="text-center text-[14px] text-brand-gray-500">This event does not need registration.</p>;
  } else {
    content = (
      <>
        <p className="text-center text-[14px] text-brand-gray-500">
          You will be registered with the name and contact details on your account.
        </p>
        {error && <FormAlert variant="error">{error}</FormAlert>}
        <Button size="lg" type="button" className="h-[56px] w-full" disabled={submitting} onClick={() => void register()}>
          {submitting ? 'Registering…' : 'Register'}
        </Button>
      </>
    );
  }

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink="/dashboard/events"
      title="Register for event"
    >
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push('/dashboard/events')}
          aria-label="Go back"
          className="text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <div className="flex flex-col items-center gap-3 text-center">
          <Image
            src="/auth/infinity-blue.svg"
            alt="Go Worship"
            width={64}
            height={22}
            className="h-[22px] w-[64px]"
          />
          <h1 className="max-w-[420px] text-[24px] leading-[120%] font-bold -tracking-[0.02em] lg:text-[28px]">
            Register for {event?.title ?? 'event'}
          </h1>
          {event && (
            <p className="text-[14px] text-brand-gray-500">
              {[formatEventTime(event.startAt), event.location].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>

        {content}
      </div>
    </SheetPage>
  );
}
