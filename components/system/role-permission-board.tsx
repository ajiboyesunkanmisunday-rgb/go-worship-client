'use client';

import { GripVertical } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { SystemPermission } from '@/lib/api/system';

type Zone = 'assigned' | 'available';

const permissionId = (p: SystemPermission) => String(p.id ?? p.code ?? '');

/**
 * Two lists for one role: what it holds and what it could still hold.
 * A permission moves between them by dragging it or by ticking its checkbox.
 */
export function RolePermissionBoard({
  permissions,
  assigned,
  locked,
  onChange,
}: {
  permissions: SystemPermission[];
  assigned: Set<string>;
  locked: boolean;
  onChange: (ids: string[], assign: boolean) => void;
}) {
  const [dragging, setDragging] = useState<string>();
  const [over, setOver] = useState<Zone>();

  const held = permissions.filter((p) => assigned.has(permissionId(p)));
  const available = permissions.filter((p) => !assigned.has(permissionId(p)));

  const drop = (zone: Zone) => {
    if (dragging) onChange([dragging], zone === 'assigned');
    setDragging(undefined);
    setOver(undefined);
  };

  const renderZone = (zone: Zone, title: string, items: SystemPermission[], empty: string) => (
    <section
      aria-label={title}
      onDragOver={(e) => {
        if (locked || !dragging) return;
        e.preventDefault();
        setOver(zone);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(undefined);
      }}
      onDrop={(e) => {
        e.preventDefault();
        drop(zone);
      }}
      className={cn(
        'rounded-[12px] border-2 border-dashed p-3 transition-colors',
        over === zone ? 'border-brand-blue bg-[#f4f7ff]' : 'border-[#e3e7f0] bg-white'
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[12px] font-semibold uppercase tracking-wide text-brand-blue">
          {title} <span className="text-brand-gray-500">({items.length})</span>
        </h3>
        {!locked && items.length > 0 && (
          <button
            type="button"
            onClick={() => onChange(items.map(permissionId), zone === 'available')}
            className="text-[11px] font-medium text-brand-blue hover:underline"
          >
            {zone === 'available' ? 'Add all' : 'Remove all'}
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="rounded-[8px] px-3 py-5 text-center text-[12px] text-brand-gray-500">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {items.map((p) => {
            const id = permissionId(p);
            return (
              <li
                key={id}
                draggable={!locked}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', id);
                  setDragging(id);
                }}
                onDragEnd={() => {
                  setDragging(undefined);
                  setOver(undefined);
                }}
                className={cn(
                  'flex items-start gap-2 rounded-[10px] border border-[#eee] bg-white px-2.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]',
                  !locked && 'cursor-grab active:cursor-grabbing',
                  dragging === id && 'opacity-40'
                )}
              >
                {!locked && <GripVertical className="mt-0.5 size-4 shrink-0 text-brand-gray-400" aria-hidden="true" />}
                <input
                  id={`permission-${id}`}
                  type="checkbox"
                  checked={zone === 'assigned'}
                  disabled={locked}
                  onChange={() => onChange([id], zone === 'available')}
                  className="mt-0.5 size-4 shrink-0 accent-brand-blue"
                />
                <label htmlFor={`permission-${id}`} className="flex min-w-0 flex-1 flex-col">
                  <span className="field-label">{p.name ?? p.code}</span>
                  {p.description && <span className="text-[11px] text-brand-gray-500">{p.description}</span>}
                </label>
                {p.resource && (
                  <span className="shrink-0 rounded-full bg-[#f2f2f2] px-2 py-0.5 text-[10px] text-[#555]">
                    {String(p.resource)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  return (
    <div className="mt-3 flex flex-col gap-3">
      {renderZone('assigned', 'Assigned to this role', held, 'No permissions yet. Drag one here, or tick it below.')}
      {renderZone('available', 'Available to add', available, 'Every permission is already assigned.')}
    </div>
  );
}
