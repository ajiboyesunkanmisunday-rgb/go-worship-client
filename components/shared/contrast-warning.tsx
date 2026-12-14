import { hardToRead, type BrandPageColours } from '@/lib/site-colours';

/** Says when the brand's page colours would leave words hard to read. */
export function ContrastWarning({ brand }: { brand: BrandPageColours }) {
  if (!hardToRead(brand)) return null;
  return (
    <p role="status" className="col-span-full mt-3 text-[13px] text-[#b3261e]">
      Words may be hard to read with these page colors. Use darker text or a lighter background.
    </p>
  );
}
