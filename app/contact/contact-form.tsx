'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api/client';
import { getContactMessageConfig, sendContactMessage } from '@/lib/api/public';
import { isUnavailableError } from '@/components/shared/unavailable-notice';
import { useLoad } from '@/lib/api/use-load';
import { CheckCircle } from 'lucide-react';

type SubmitResult = {
  referenceCode?: string;
  reference?: string;
  id?: string;
  [key: string]: unknown;
};

const CAPTCHA_POLICIES = [
  { label: 'Privacy', href: 'https://policies.google.com/privacy' },
  { label: 'Terms', href: 'https://policies.google.com/terms' },
];

export function ContactForm() {
  const captcha = useLoad(getContactMessageConfig);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const remaining = 4000 - message.length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !consent) return;
    setBusy(true);
    setError(null);
    try {
      const fields = {
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      };
      let siteKey = '';
      try {
        siteKey = (await getContactMessageConfig()).siteKey?.trim() ?? '';
      } catch (configError) {
        if (!isUnavailableError(configError)) throw configError;
      }
      if (!siteKey) {
        setError('This form is not available right now. Please use the contact details on this page.');
        return;
      }
      const result: SubmitResult = await sendContactMessage(siteKey, { ...fields, consent: true });
      type R = Record<string, unknown>;
      const inner = ((result as R)?.data as R | undefined) ?? (result as R);
      const ref =
        String(inner?.referenceCode ?? inner?.reference ?? inner?.id ?? '');
      setReference(ref || 'confirmed');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setConsent(false);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status < 500
          ? err.message
          : 'Your message could not be sent. Please try again, or use the contact details on this page.'
      );
    } finally {
      setBusy(false);
    }
  }

  if (reference) {
    return (
      <div className="flex items-start gap-3 rounded-[12px] border border-[#d4edda] bg-[#f0fbf4] p-5">
        <CheckCircle className="mt-0.5 size-5 shrink-0 text-[#22c55e]" />
        <div>
          <p className="text-[15px] font-semibold text-[#166534]">Message received.</p>
          {reference !== 'confirmed' && (
            <p className="mt-1 text-[13px] text-[#166534]">Reference: {reference}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <h2 className="text-[28px] font-bold -tracking-[0.02em] text-[#111]">How can we help?</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-brand-gray-500">
          Your enquiry goes to this account&apos;s admin team. Please do not include card details,
          passwords or other sensitive information.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-[8px] bg-[#fff4f4] px-4 py-3 text-[13px] text-[#dc2626]">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="cf-name" className="text-[13px] font-medium text-[#333]">
          Your name
        </label>
        <Input
          id="cf-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={120}
          placeholder="Full name"
          className="h-[46px]"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="cf-email" className="text-[13px] font-medium text-[#333]">
          Email address
        </label>
        <Input
          id="cf-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          maxLength={254}
          placeholder="you@example.com"
          className="h-[46px]"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="cf-subject" className="text-[13px] font-medium text-[#333]">
          Subject
        </label>
        <Input
          id="cf-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
          maxLength={200}
          placeholder="What is this about?"
          className="h-[46px]"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="cf-message" className="text-[13px] font-medium text-[#333]">
          Your message
        </label>
        <Textarea
          id="cf-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          maxLength={4000}
          rows={6}
          placeholder="Tell us how we can help…"
          className="resize-none"
        />
        <p className="text-right text-[12px] text-brand-gray-400">
          {remaining.toLocaleString()} characters remaining
        </p>
      </div>

      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-brand-blue"
          required
        />
        <span className="text-[13px] leading-relaxed text-brand-gray-600">
          I agree that the account&apos;s admin team may contact me about this enquiry.
        </span>
      </label>

      <Button
        type="submit"
        size="lg"
        className="h-[52px] w-full"
        disabled={busy || !consent}
      >
        {busy ? 'Sending…' : 'Send message'}
      </Button>

      {captcha.data?.siteKey?.trim() && (
        <p className="text-center text-[11px] text-brand-gray-400">
          Protected by reCAPTCHA
          {CAPTCHA_POLICIES.map(({ label, href }) => (
            <span key={label}>
              {' '}&middot;{' '}
              <a href={href} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#333]">
                {label}
              </a>
            </span>
          ))}
        </p>
      )}
    </form>
  );
}
