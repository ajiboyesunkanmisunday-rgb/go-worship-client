'use client';

import { useEffect } from 'react';

function labelCells(table: HTMLTableElement) {
  const headers = [...table.querySelectorAll('thead th')].map((th) => th.textContent?.trim() ?? '');
  table.querySelectorAll('tbody tr').forEach((row) => {
    [...row.children].forEach((cell, index) => {
      if (!(cell instanceof HTMLElement) || cell.hasAttribute('colspan')) return;
      const label = headers[index] ?? '';
      if (cell.dataset.label !== label) cell.dataset.label = label;
    });
  });
}

/**
 * Gives every cell of a grid table the name of its column, so the stylesheet can
 * show each row as a labelled card on a phone.
 */
export function TableLabels() {
  useEffect(() => {
    let frame = 0;
    const run = () => document.querySelectorAll<HTMLTableElement>('table.grid-table').forEach(labelCells);
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(run);
    };
    run();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
