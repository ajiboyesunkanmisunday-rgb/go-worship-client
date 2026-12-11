'use client';

import { toast } from 'sonner';

const LIMIT = 2 * 1024 * 1024;

/** Fills a template's JSON box from a file on the device. */
export function JsonFileInput({ onText }: { onText: (text: string) => void }) {
  return (
    <label className="flex flex-col gap-1 text-[12px] text-brand-gray-500">
      Or choose a JSON file (up to 2 MB)
      <input
        type="file"
        accept=".json,application/json"
        className="text-[12px]"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          if (file.size > LIMIT) {
            toast.error('That file is larger than 2 MB.');
            e.target.value = '';
            return;
          }
          file.text().then(onText, () => toast.error('The file could not be read.'));
        }}
      />
    </label>
  );
}
