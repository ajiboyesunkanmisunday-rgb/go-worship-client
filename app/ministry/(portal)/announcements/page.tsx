'use client';

import { useEffect, useState } from 'react';
import { Megaphone, Bell, Mail, MessageSquare, Send, ChevronDown, ChevronUp } from 'lucide-react';
import {
  sendTenantCommunication,
  getTenantCommunicationsSent,
  getTenantCommunicationRecipients,
} from '@/lib/api/tenant';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type SentItem = {
  id: string;
  subject: string;
  body?: string;
  channels: string[];
  status: string;
  recipientCount: number;
  createdAt: string;
};

type Recipient = { name?: string; email?: string; userId?: string };

const CHANNELS = [
  { key: 'push', label: 'Push', icon: Bell },
  { key: 'email', label: 'Email', icon: Mail },
  { key: 'sms', label: 'SMS', icon: MessageSquare },
];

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

function parseSent(data: unknown): SentItem[] {
  type R = Record<string, unknown>;
  let arr: R[] = [];
  if (Array.isArray(data)) arr = data as R[];
  else if (data && typeof data === 'object') {
    const d = data as R;
    for (const k of ['content', 'data', 'items', 'results']) {
      if (Array.isArray(d[k])) { arr = d[k] as R[]; break; }
    }
  }
  return arr
    .map((b) => ({
      id: String(b['batchId'] ?? b['id'] ?? ''),
      subject: String(b['subject'] ?? b['title'] ?? b['name'] ?? ''),
      body: b['body'] ? String(b['body']) : undefined,
      channels: Array.isArray(b['channels']) ? (b['channels'] as string[]) : [],
      status: String(b['status'] ?? 'SENT'),
      recipientCount: Number(b['recipientCount'] ?? b['recipients'] ?? 0),
      createdAt: String(b['sentAt'] ?? b['createdAt'] ?? ''),
    }))
    .filter((b) => b.id);
}

export default function MinistryAnnouncementsPage() {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [channels, setChannels] = useState<string[]>(['push', 'email']);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<SentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [recipients, setRecipients] = useState<Record<string, Recipient[]>>({});

  const loadSent = () => {
    getTenantCommunicationsSent(0, 50)
      .then((data) => setSent(parseSent(data)))
      .catch(() => setSent([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadSent(); }, []);

  const toggleChannel = (k: string) =>
    setChannels((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) {
      toast.error('Subject and message are required.');
      return;
    }
    if (channels.length === 0) {
      toast.error('Select at least one channel.');
      return;
    }
    setSubmitting(true);
    try {
      await sendTenantCommunication({
        subject: subject.trim(),
        body: body.trim(),
        audienceType: 'ALL',
        channels,
      });
      toast.success('Announcement sent to all members.');
      setSubject('');
      setBody('');
      setChannels(['push', 'email']);
      loadSent();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleExpand = (id: string) => {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!recipients[id]) {
      getTenantCommunicationRecipients(id)
        .then((data) => {
          type R = Record<string, unknown>;
          const list = Array.isArray(data) ? (data as R[]) : [];
          setRecipients((prev) => ({
            ...prev,
            [id]: list.map((r) => ({
              name: String(r['name'] ?? r['fullName'] ?? r['username'] ?? ''),
              email: String(r['email'] ?? ''),
              userId: String(r['userId'] ?? r['id'] ?? ''),
            })),
          }));
        })
        .catch(() => setRecipients((prev) => ({ ...prev, [id]: [] })));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <Megaphone className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Announcements</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Send announcements to all members of your congregation.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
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
                className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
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
                rows={5}
                className="resize-none rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                placeholder="Write your announcement here…"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Channels</label>
              <div className="flex flex-wrap gap-2">
                {CHANNELS.map((c) => {
                  const on = channels.includes(c.key);
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => toggleChannel(c.key)}
                      className={cn(
                        'flex items-center gap-2 rounded-[8px] border px-3 py-2 text-[13px] transition-colors',
                        on
                          ? 'border-brand-blue bg-[#e9f0ff] font-medium text-brand-blue'
                          : 'border-[#e5e5e5] text-[#333] hover:bg-[#f7f9fc]',
                      )}
                    >
                      <c.icon className="size-4" />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !subject.trim() || !body.trim() || channels.length === 0}
              className="flex h-[44px] items-center justify-center gap-2 rounded-[8px] bg-brand-blue text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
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
            {loading ? (
              <p className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
            ) : sent.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-brand-gray-500">No announcements sent yet.</p>
            ) : (
              sent.map((item) => {
                const isOpen = expanded === item.id;
                return (
                  <div key={item.id} className="rounded-[10px] border border-[#f0f0f0]">
                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      className="flex w-full items-start justify-between gap-2 p-4 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-[#1a1a1a]">
                          {item.subject}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-brand-gray-500">
                          {item.channels.map((ch) => (
                            <span key={ch} className="rounded-full bg-[#f2f2f2] px-2 py-0.5 capitalize">
                              {ch}
                            </span>
                          ))}
                          {item.createdAt && <span>{formatDate(item.createdAt)}</span>}
                          {item.recipientCount > 0 && (
                            <span>{item.recipientCount} recipients</span>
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
                        {item.body && (
                          <p className="mb-3 text-[13px] text-[#555]">{item.body}</p>
                        )}
                        {!recipients[item.id] ? (
                          <p className="text-[12px] text-brand-gray-400">Loading recipients…</p>
                        ) : recipients[item.id].length === 0 ? (
                          <p className="text-[12px] text-brand-gray-400">No recipient data.</p>
                        ) : (
                          <ul className="flex flex-wrap gap-2">
                            {recipients[item.id].slice(0, 8).map((r, i) => (
                              <li
                                key={i}
                                className="rounded-[6px] bg-[#eef1ff] px-2 py-0.5 text-[11px] text-brand-blue"
                              >
                                {r.name || r.email || r.userId || `Member ${i + 1}`}
                              </li>
                            ))}
                            {recipients[item.id].length > 8 && (
                              <li className="text-[11px] text-brand-gray-400">
                                +{recipients[item.id].length - 8} more
                              </li>
                            )}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
