import { REACH, type Reach } from '@/lib/message-audience';

const BOX = 'rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] outline-none focus:border-brand-blue';

/** Which churches a platform message goes to. */
export function AudienceFields({
  reach,
  chosen,
  targets,
  onReach,
  onChoose,
}: {
  reach: Reach;
  chosen: string[];
  targets: { id: string; name: string }[];
  onReach: (reach: Reach) => void;
  onChoose: (ids: string[]) => void;
}) {
  return (
    <>
      <label className="flex flex-col gap-1.5 text-[13px] font-medium">
        Send to
        <select value={reach} onChange={(e) => onReach(e.target.value as Reach)} className={`${BOX} h-[42px] font-normal`}>
          {REACH.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
      </label>
      {reach === 'one' && (
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          Tenant
          <select value={chosen[0] ?? ''} onChange={(e) => onChoose(e.target.value ? [e.target.value] : [])}
            className={`${BOX} h-[42px] font-normal`}>
            <option value="">Choose a tenant</option>
            {targets.map((target) => (
              <option key={target.id} value={target.id}>{target.name}</option>
            ))}
          </select>
        </label>
      )}
      {reach === 'several' && (
        <fieldset className="flex max-h-[200px] flex-col gap-2 overflow-y-auto rounded-[8px] border border-[#ddd] p-3">
          <legend className="px-1 text-[13px] font-medium">Tenants</legend>
          {targets.map((target) => (
            <label key={target.id} className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                className="size-4"
                checked={chosen.includes(target.id)}
                onChange={(e) =>
                  onChoose(e.target.checked ? [...chosen, target.id] : chosen.filter((id) => id !== target.id))
                }
              />
              {target.name}
            </label>
          ))}
        </fieldset>
      )}
      <p className="text-[12px] text-brand-gray-500">
        Reaches each tenant&apos;s administrators and staff. A notification reaches only tenants with an active
        subscription.
      </p>
    </>
  );
}
