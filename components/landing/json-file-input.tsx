'use client';

import { toast } from 'sonner';
import { readTemplateFile, type TemplateFile } from '@/lib/template-content';

const LIMIT = 2 * 1024 * 1024;

/** Reads a template file from the device. `onFile` may throw to refuse it. */
export function JsonFileInput({ onFile }: { onFile: (file: TemplateFile) => void }) {
  return (
    <label className="flex flex-col gap-1 text-[12px] text-brand-gray-500">
      Or choose a JSON file (up to 2 MB)
      <input
        type="file"
        accept=".json,application/json"
        className="text-[12px]"
        onChange={(e) => {
          const input = e.target;
          const file = input.files?.[0];
          if (!file) return;
          const refuse = (message: string) => {
            toast.error(message);
            input.value = '';
          };
          if (file.size > LIMIT) {
            refuse('That file is larger than 2 MB.');
            return;
          }
          file.text().then(
            (text) => {
              try {
                onFile(readTemplateFile(text));
              } catch (err) {
                refuse(err instanceof Error ? err.message : 'The file is not a template.');
              }
            },
            () => refuse('The file could not be read.')
          );
        }}
      />
    </label>
  );
}
