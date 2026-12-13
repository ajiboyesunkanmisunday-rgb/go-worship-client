'use client';

import { useRef, useState, type ReactNode } from 'react';
import { PreviewFrame, SCREENS } from './preview-frame';

const WIDTHS = Object.values(SCREENS).map((screen) => screen.width);
const LONGEST_WAIT = 4000;

/** Waits for the styles and fonts a measurement depends on. */
async function settled(page: Document) {
  const styles = [...page.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(
    (link) =>
      link.sheet ??
      new Promise((done) => {
        link.addEventListener('load', done, { once: true });
        link.addEventListener('error', done, { once: true });
      })
  );
  await Promise.race([
    Promise.all(styles).then(() => page.fonts.ready),
    new Promise((done) => setTimeout(done, LONGEST_WAIT)),
  ]);
  await new Promise((done) => setTimeout(done, 50));
}

/**
 * Draws every page at phone, tablet and desktop widths, out of sight and one at
 * a time, and reports what `measure` finds wrong.
 */
export function TemplateFitCheck({
  pages,
  render,
  measure,
  onDone,
}: {
  pages: string[];
  render: (page: string) => ReactNode;
  measure: (body: HTMLElement, width: number) => string[];
  onDone: (issues: string[]) => void;
}) {
  const [step, setStep] = useState(0);
  const found = useRef(new Set<string>());
  const measured = useRef(-1);
  const total = pages.length * WIDTHS.length;
  const page = pages[Math.floor(step / WIDTHS.length)];
  const width = WIDTHS[step % WIDTHS.length];

  const read = async (body: HTMLElement) => {
    if (measured.current >= step) return;
    measured.current = step;
    body.querySelectorAll('details').forEach((details) => {
      details.open = true;
    });
    await settled(body.ownerDocument);
    measure(body, width).forEach((issue) => found.current.add(issue));
    if (step + 1 < total) setStep(step + 1);
    else onDone([...found.current]);
  };

  return (
    <div aria-hidden="true" inert className="fixed left-[-10000px] top-0 h-[800px] w-[1280px]">
      <PreviewFrame key={step} title="Layout check" width={width} onRender={(body) => void read(body)}>
        {render(page)}
      </PreviewFrame>
    </div>
  );
}
