import { cn } from '@/lib/utils';

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function pickerValue(value: string): string {
  if (/^#[0-9a-f]{3}$/i.test(value)) return `#${[...value.slice(1)].map((d) => d + d).join('')}`;
  return HEX_COLOR.test(value) ? value.slice(0, 7) : '#000000';
}

/** A colour typed as hex, with the picker beside it. */
export function ColorField({
  label,
  value = '',
  onChange,
}: {
  label: string;
  value: string | undefined;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const invalid = value !== '' && !HEX_COLOR.test(value);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[13px] font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="text"
          aria-label={label}
          aria-invalid={invalid}
          value={value}
          onChange={onChange}
          placeholder="#2D478F"
          className={cn(
            'h-[42px] w-full min-w-0 rounded-[8px] border px-3 font-mono text-[13px] outline-none focus:border-brand-blue',
            invalid ? 'border-[#eb0000]' : 'border-[#ddd]'
          )}
        />
        <input
          type="color"
          aria-label={`Pick ${label.toLowerCase()}`}
          value={pickerValue(value)}
          onChange={onChange}
          className="size-[42px] shrink-0 cursor-pointer rounded-[8px] border border-[#ddd] bg-transparent p-1"
        />
      </div>
      {invalid && <p className="text-[11px] text-[#eb0000]">Use a hex colour such as #2D478F.</p>}
    </div>
  );
}
