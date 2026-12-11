'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Monitor, Smartphone, Tablet } from 'lucide-react';
import { cn } from '@/lib/utils';

export const SCREENS = {
  desktop: { label: 'Desktop', width: 1280, icon: Monitor },
  tablet: { label: 'Tablet', width: 768, icon: Tablet },
  phone: { label: 'Phone', width: 390, icon: Smartphone },
} as const;

export type Screen = keyof typeof SCREENS;

/* A header fixed to the window would cover the text under it while a preview scrolls. */
const PREVIEW_CSS = `
nav.fixed { position: absolute !important; }
[data-editing] { outline: 3px solid #f59e0b !important; outline-offset: 4px; }
`;

/**
 * Draws its children in a window of the given width, scaled to fit, so the page's
 * own breakpoints apply. Links and buttons inside do nothing; `onPick` receives
 * whatever is clicked, and `onRender` runs after each change to the page.
 */
export function PreviewFrame({
  title,
  width,
  children,
  onRender,
  onPick,
}: {
  title: string;
  width: number;
  children: ReactNode;
  onRender?: (body: HTMLElement) => void;
  onPick?: (target: Element) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (body) onRender?.(body);
  });

  const prepare = (frame: HTMLIFrameElement) => {
    const page = frame.contentDocument;
    if (!page) return;
    document
      .querySelectorAll('link[rel="stylesheet"], style')
      .forEach((sheet) => page.head.appendChild(sheet.cloneNode(true)));
    const own = page.createElement('style');
    own.textContent = PREVIEW_CSS;
    page.head.appendChild(own);
    page.documentElement.className = document.documentElement.className;
    page.documentElement.style.cssText = document.documentElement.style.cssText;
    page.body.className = document.body.className;
    setBody(page.body);
  };

  const scale = size.width ? Math.min(1, size.width / width) : 0;

  return (
    <div ref={box} className="relative h-full w-full overflow-hidden">
      <iframe
        title={title}
        srcDoc="<!doctype html><html lang='en'><head></head><body></body></html>"
        onLoad={(e) => prepare(e.currentTarget)}
        className="absolute top-0 origin-top-left border-0 bg-white shadow-md"
        style={{
          width,
          height: scale ? size.height / scale : 0,
          left: (size.width - width * scale) / 2,
          transform: `scale(${scale})`,
        }}
      />
      {body &&
        createPortal(
          <div
            onClickCapture={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onPick?.(e.target as Element);
            }}
            onPointerDownCapture={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onSubmitCapture={(e) => e.preventDefault()}
          >
            {children}
          </div>,
          body
        )}
    </div>
  );
}

/** Chooses which page a preview shows and the size of screen it imitates. */
export function PreviewControls({
  pages,
  page,
  onPage,
  screen,
  onScreen,
}: {
  pages: { slug: string; title: string }[];
  page: string;
  onPage: (page: string) => void;
  screen: Screen;
  onScreen: (screen: Screen) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex min-w-0 items-center gap-2 text-[13px] font-medium">
        Page
        <select
          value={page}
          onChange={(e) => onPage(e.target.value)}
          className="h-9 min-w-0 max-w-[220px] rounded-[8px] border border-[#ddd] bg-white px-2 text-[13px] outline-none focus:border-brand-blue"
        >
          <option value="">Home page</option>
          {pages.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.title}
            </option>
          ))}
        </select>
      </label>
      <div role="group" aria-label="Screen size" className="flex rounded-[8px] border border-[#ddd] p-0.5">
        {(Object.keys(SCREENS) as Screen[]).map((key) => {
          const { label, icon: Icon } = SCREENS[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={screen === key}
              onClick={() => onScreen(key)}
              className={cn(
                'flex h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium',
                screen === key ? 'bg-brand-blue text-white' : 'text-brand-gray-500 hover:bg-[#f5f5f5]'
              )}
            >
              <Icon aria-hidden="true" className="size-3.5" />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
