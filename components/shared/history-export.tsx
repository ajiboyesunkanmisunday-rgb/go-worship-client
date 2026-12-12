'use client';

import { useState } from 'react';
import { apiUrl } from '@/lib/api/config';

export const HISTORY_BUTTON =
  'rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-[#f5f5f5] disabled:opacity-50';

type ExportFormat = 'csv' | 'pdf';

/** Downloads every record of a billing history as CSV or PDF. */
export function HistoryExport({ path, title, disabled }: { path: string; title: string; disabled?: boolean }) {
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [error, setError] = useState('');

  async function download(format: ExportFormat) {
    setExporting(format);
    setError('');
    try {
      const res = await fetch(apiUrl(`${path}?format=${format}`), { credentials: 'same-origin' });
      if (!res.ok) throw new Error(`The report could not be prepared (${res.status}).`);
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title.toLowerCase().replaceAll(' ', '-')}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not download this report.');
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2" aria-label="Export all records">
        {(['csv', 'pdf'] as const).map((format) => (
          <button
            key={format}
            type="button"
            className={HISTORY_BUTTON}
            disabled={disabled || exporting !== null}
            onClick={() => void download(format)}
          >
            {exporting === format ? `Preparing ${format.toUpperCase()}…` : `Download ${format.toUpperCase()}`}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-[13px] text-[#e53e3e]">{error}</p>}
    </div>
  );
}
