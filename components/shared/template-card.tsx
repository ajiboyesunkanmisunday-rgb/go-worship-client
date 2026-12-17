'use client';

import type { LucideIcon } from 'lucide-react';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export type TemplateTone = 'active' | 'published' | 'draft' | 'archived';

export type TemplateAction = {
  label: string;
  onSelect: () => void;
  icon?: LucideIcon;
};

type Props = {
  name: string;
  description?: string;
  code?: string;
  type?: string;
  version?: string;
  tone: TemplateTone;
  statusText: string;
  note?: string;
  /** The main thing to do with this template; drawn as the filled button. */
  main: TemplateAction;
  /** Other everyday actions, drawn as outlined buttons. */
  actions: TemplateAction[];
  /** Less common actions, kept in the More menu. */
  more: TemplateAction[];
  /** Destructive actions, listed last in the More menu. */
  danger: TemplateAction[];
};

const STATUS_STYLE: Record<TemplateTone, string> = {
  active: 'bg-[#e7f7ee] text-[#1c7c46]',
  published: 'bg-brand-blue/10 text-brand-blue',
  draft: 'bg-[#fff4e5] text-[#9a5200]',
  archived: 'bg-[#f2f2f2] text-brand-gray-500',
};

const BUTTON = 'flex h-9 items-center gap-1.5 rounded-[8px] px-3.5 text-[13px] font-medium transition-colors';

/** One installed template: what it is, where it stands, and what can be done with it. */
export function TemplateCard({
  name,
  description,
  code,
  type,
  version,
  tone,
  statusText,
  note,
  main,
  actions,
  more,
  danger,
}: Props) {
  const MainIcon = main.icon;
  return (
    <article
      className={cn(
        'flex min-w-0 flex-col gap-4 rounded-[14px] border bg-white p-5',
        tone === 'active' ? 'border-brand-blue/40 shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand-blue)_8%,transparent)]' : 'border-[#eee]'
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-card-title break-words">{name}</h3>
          {note && <p className="mt-0.5 text-[12px] text-brand-gray-500">{note}</p>}
        </div>
        <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium', STATUS_STYLE[tone])}>
          {statusText}
        </span>
      </header>

      {description && <p className="text-[13px] leading-relaxed text-brand-gray-500">{description}</p>}

      <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-brand-gray-500">
        {version && (
          <div className="flex gap-1">
            <dt className="sr-only">Version</dt>
            <dd className="font-medium text-[#333]">Version {version}</dd>
          </div>
        )}
        {type && (
          <div className="flex gap-1">
            <dt className="sr-only">Type</dt>
            <dd>{type}</dd>
          </div>
        )}
        {code && (
          <div className="flex min-w-0 gap-1">
            <dt className="sr-only">Code</dt>
            <dd className="min-w-0 break-all font-mono text-[11px]">{code}</dd>
          </div>
        )}
      </dl>

      <footer className="mt-auto flex flex-wrap items-center gap-2 border-t border-[#f2f2f2] pt-4">
        <button
          type="button"
          onClick={main.onSelect}
          className={cn(BUTTON, 'bg-brand-blue text-white hover:opacity-90')}
        >
          {MainIcon && <MainIcon aria-hidden="true" className="size-4" />}
          {main.label}
        </button>
        {actions.map(({ label, onSelect, icon: Icon }) => (
          <button
            key={label}
            type="button"
            onClick={onSelect}
            className={cn(BUTTON, 'border border-[#ddd] text-[#333] hover:bg-[#f6f8fc]')}
          >
            {Icon && <Icon aria-hidden="true" className="size-4" />}
            {label}
          </button>
        ))}
        {(more.length > 0 || danger.length > 0) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`More actions for ${name}`}
                className="icon-stack ml-auto min-h-9 min-w-9 rounded-[8px] border border-[#ddd] px-1 text-brand-gray-500 transition-colors hover:bg-[#f6f8fc]"
              >
                <MoreHorizontal aria-hidden="true" className="size-4" />
                <span className="icon-label">More</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[200px]">
              {more.map(({ label, onSelect, icon: Icon }) => (
                <DropdownMenuItem key={label} className="gap-2 text-[13px]" onSelect={onSelect}>
                  {Icon && <Icon aria-hidden="true" className="size-4" />}
                  {label}
                </DropdownMenuItem>
              ))}
              {more.length > 0 && danger.length > 0 && <DropdownMenuSeparator />}
              {danger.map(({ label, onSelect, icon: Icon }) => (
                <DropdownMenuItem
                  key={label}
                  className="gap-2 text-[13px] text-[#c40000] focus:text-[#c40000]"
                  onSelect={onSelect}
                >
                  {Icon && <Icon aria-hidden="true" className="size-4" />}
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </footer>
    </article>
  );
}
