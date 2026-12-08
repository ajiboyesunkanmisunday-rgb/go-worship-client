'use client';

import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { api } from '@/lib/api/client';

type Enquiry = {
  id?: string;
  enquiryId?: string;
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  status?: string;
  createdAt?: string;
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function WebsiteEnquiriesPage() {
  const [rows, setRows] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    api
      .get<unknown>('/tenant/communications/enquiries')
      .then((data) => {
        type R = Record<string, unknown>;
        const items = Array.isArray(data)
          ? (data as R[])
          : Array.isArray((data as R)?.['content'])
            ? ((data as R)['content'] as R[])
            : [];
        setRows(items as Enquiry[]);
      })
      .catch((err) => {
        const status = (err as { status?: number }).status;
        if (status === 404 || status === 501) {
          setUnavailable(true);
        }
        setRows([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <Mail className="size-5 text-brand-blue" />
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-0.5">
            COMMUNICATION CENTER
          </p>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Website enquiries</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Messages submitted via the public contact form.
          </p>
        </div>
      </div>

      <div className="rounded-[14px] bg-white p-6">
        {loading ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : unavailable ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">
            Website enquiries are not available. Enable them from the branding settings.
          </p>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No website enquiries yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#f0f0f0] text-left text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Subject</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => {
                  const id = row.id ?? row.enquiryId ?? String(i);
                  return (
                    <tr key={id} className="border-b border-[#f9f9f9]">
                      <td className="py-3 pr-4 font-medium text-[#1a1a1a]">{row.name || '—'}</td>
                      <td className="py-3 pr-4 text-brand-gray-500">{row.email || '—'}</td>
                      <td className="py-3 pr-4 text-brand-gray-500">{row.subject || '—'}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-[#f5f5f5] px-2 py-0.5 text-[11px] font-medium text-brand-gray-500">
                          {row.status || 'New'}
                        </span>
                      </td>
                      <td className="py-3 text-brand-gray-500">
                        {row.createdAt ? formatDate(row.createdAt) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
