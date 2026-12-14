import { FUND_TYPES, fundProblems } from '@/lib/fund';

type Fund = { name: string; code: string; fundType: string; description: string };

const BOX =
  'rounded-[6px] border border-[#e5e5e5] bg-white px-3 py-2.5 text-[13px] font-normal outline-none focus:border-brand-blue';
const LABEL = 'flex flex-col gap-1.5 text-[13px] font-medium text-[#333]';

/** The fields of a donation fund, held to the rules the API applies. */
export function FundFields({ fund, onChange }: { fund: Fund; onChange: (changed: Partial<Fund>) => void }) {
  const codeProblem = fund.code ? fundProblems(fund).code : undefined;
  return (
    <>
      <label className={LABEL}>
        Fund Name *
        <input required maxLength={120} className={BOX} placeholder="e.g. General Tithe" value={fund.name}
          onChange={(e) => onChange({ name: e.target.value })} />
      </label>
      <label className={LABEL}>
        Fund Code *
        <input required maxLength={60} className={BOX} placeholder="e.g. TITHE" value={fund.code}
          aria-invalid={Boolean(codeProblem)} onChange={(e) => onChange({ code: e.target.value })} />
        {codeProblem && <span className="text-[12px] font-normal text-destructive">{codeProblem}</span>}
      </label>
      <label className={LABEL}>
        Fund Type *
        <select required className={BOX} value={fund.fundType} onChange={(e) => onChange({ fundType: e.target.value })}>
          <option value="">Choose a type</option>
          {FUND_TYPES.map((type) => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
      </label>
      <label className={LABEL}>
        Description
        <input maxLength={500} className={BOX} placeholder="Optional description" value={fund.description}
          onChange={(e) => onChange({ description: e.target.value })} />
      </label>
    </>
  );
}
