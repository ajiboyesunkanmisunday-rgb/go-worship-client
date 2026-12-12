'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { TemplateLibraryItem } from '@/lib/api/system';
import { isNewDesign } from '@/lib/template-catalog';

/** Marks a design added in the last month. Place inside a positioned preview area. */
export function NewDesignBadge({ addedAt }: { addedAt: string | undefined }) {
  if (!isNewDesign(addedAt)) return null;
  return (
    <span className="pointer-events-none absolute left-2 top-2 z-10 rounded-full bg-brand-navy px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
      NEW
    </span>
  );
}

export function TemplateDesignDetails({ design }: { design: TemplateLibraryItem }) {
  const [open, setOpen] = useState(false);
  const added = Date.parse(design.createdAt ?? '');
  const details = [
    ['Template code', design.id],
    ['Version', design.version],
    ['Schema', String(design.content?.schemaVersion ?? '')],
    ['Category', design.collection],
    ['Available to', design.providerType === 'system' ? 'The platform only' : 'Churches and the platform'],
    ['Library', design.uploaded ? 'Shared library' : 'Built in'],
    ['Added', Number.isFinite(added) ? new Date(added).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''],
  ].filter(([, value]) => value);

  return (
    <div className="border-t border-[#f0f0f0] pt-2.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-[12px] font-medium text-brand-blue"
      >
        Design details
        {open ? <ChevronDown aria-hidden="true" className="size-3.5" /> : <ChevronRight aria-hidden="true" className="size-3.5" />}
      </button>
      {open && (
        <dl className="mt-2.5 flex flex-col gap-1.5 text-[11px] text-brand-gray-500">
          {details.map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-3">
              <dt>{label}</dt>
              <dd className="min-w-0 break-all text-right font-medium text-[#333]">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
