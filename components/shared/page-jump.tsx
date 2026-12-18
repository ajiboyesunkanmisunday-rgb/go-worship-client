'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { CornerDownLeft, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { matchesSearch } from '@/lib/list-search';
import { EmptyState } from '@/components/shared/empty-state';

export type JumpGroup = { label: string; items: { href: string; label: string }[] };

const OPEN_EVENT = 'page-jump:open';

function typingInField(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** The small button in the topbar that opens the page jump. */
export function PageJumpButton({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      aria-label="Go to a page"
      className={
        tone === 'dark'
          ? 'icon-stack hidden rounded-[8px] px-2 py-1 text-white/70 hover:text-white lg:inline-flex'
          : 'icon-stack hidden rounded-[8px] px-2 py-1 text-brand-gray-500 hover:text-black lg:inline-flex'
      }
    >
      <Search className="size-5" />
      <span className="icon-label">Go to</span>
    </button>
  );
}

/** Opens with Ctrl or Cmd plus K, or "/" outside a text field, and takes the person to any page in the menu. */
export function PageJump({ groups }: { groups: JumpGroup[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      } else if (event.key === '/' && !event.metaKey && !event.ctrlKey && !typingInField(event.target)) {
        event.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  const pages = useMemo(
    () => groups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.label }))),
    [groups]
  );
  const shown = useMemo(() => pages.filter((page) => matchesSearch(query, page.label, page.group)), [pages, query]);
  const current = Math.min(active, Math.max(shown.length - 1, 0));

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setQuery('');
      setActive(0);
    }
  };

  const go = (href: string) => {
    close(false);
    router.push(href);
  };

  const onInputKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive(Math.min(current + 1, shown.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(Math.max(current - 1, 0));
    } else if (event.key === 'Enter' && shown[current]) {
      event.preventDefault();
      go(shown[current].href);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed left-1/2 top-[12vh] z-50 flex max-h-[70vh] w-[92%] max-w-[520px] -translate-x-1/2 flex-col overflow-hidden rounded-[16px] bg-white shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
          <Dialog.Title className="sr-only">Go to a page</Dialog.Title>
          <Dialog.Description className="sr-only">Type a page name, then press Enter.</Dialog.Description>
          <div className="flex items-center gap-3 border-b border-[#eef0f5] px-4">
            <Search aria-hidden="true" className="size-5 shrink-0 text-brand-gray-500" />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKey}
              placeholder="Go to a page"
              aria-label="Go to a page"
              role="combobox"
              aria-expanded="true"
              aria-controls="page-jump-list"
              className="h-14 w-full bg-transparent text-[16px] outline-none placeholder:text-brand-gray-400"
            />
          </div>
          <ul id="page-jump-list" role="listbox" className="overflow-y-auto p-2">
            {shown.length === 0 ? (
              <li>
                <EmptyState title="No page matches" hint="Try another word." compact />
              </li>
            ) : (
              shown.map((page, index) => (
                <li key={page.href} role="option" aria-selected={index === current}>
                  <button
                    type="button"
                    onClick={() => go(page.href)}
                    onMouseMove={() => setActive(index)}
                    className={
                      index === current
                        ? 'flex min-h-11 w-full items-center justify-between gap-3 rounded-[10px] bg-brand-blue/10 px-3 text-left'
                        : 'flex min-h-11 w-full items-center justify-between gap-3 rounded-[10px] px-3 text-left'
                    }
                  >
                    <span className="text-[14px] font-medium text-[#1a1a1a]">{page.label}</span>
                    <span className="flex items-center gap-2 text-[12px] text-brand-gray-500">
                      {page.group}
                      {index === current && <CornerDownLeft aria-hidden="true" className="size-3.5" />}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
