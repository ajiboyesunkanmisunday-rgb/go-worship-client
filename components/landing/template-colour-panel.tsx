import { RotateCcw } from 'lucide-react';
import { contrast, SITE_COLOURS, type ColourKey, type SiteColours } from '@/lib/site-colours';

/* Pairs a visitor has to read, checked against the 4.5 to 1 that body text needs. */
const READABLE: [ColourKey, ColourKey, string][] = [
  ['heading', 'background', 'Headings are hard to read on this page background.'],
  ['text', 'background', 'Body text is hard to read on this page background.'],
  ['onDark', 'dark', 'Text on color is hard to read on the dark sections.'],
];

export function TemplateColourPanel({
  chosen,
  standard,
  onChange,
}: {
  chosen: SiteColours;
  /** What shows where nothing is chosen. */
  standard: Record<ColourKey, string>;
  /** Without a value the color goes back to the standard one. */
  onChange: (key: ColourKey, value?: string) => void;
}) {
  const shown = (key: ColourKey) => chosen[key] ?? standard[key];

  return (
    <>
      <p className="text-[13px] text-brand-gray-500">
        Colors chosen here apply to this template only and come before your Branding colors.
      </p>
      {READABLE.filter(
        ([text, ground]) => (chosen[text] || chosen[ground]) && contrast(shown(text), shown(ground)) < 4.5
      ).map(([text, , warning]) => (
        <p key={text} role="alert" className="text-[12px] text-[#b45309]">
          {warning}
        </p>
      ))}
      <ul className="flex flex-col gap-3">
        {SITE_COLOURS.map(({ key, name, hint }) => (
          <li key={key} className="flex items-center gap-3">
            <input
              type="color"
              aria-label={name}
              value={shown(key)}
              onChange={(e) => onChange(key, e.target.value)}
              className="size-10 shrink-0 cursor-pointer rounded-[8px] border border-[#ddd] bg-white p-0.5"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium">{name}</span>
              <span className="block text-[12px] text-brand-gray-500">{hint}</span>
            </span>
            {chosen[key] && (
              <button
                type="button"
                onClick={() => onChange(key)}
                aria-label={`Use the standard color for ${name}`}
                title="Use the standard color"
                className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#ddd] text-brand-blue hover:opacity-70"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
