'use client';

import { useCallback, useState } from 'react';
import { applyOrder, loadOrder, moveItem, saveOrder } from './view-order';

/** A list the reader can rearrange, with the arrangement kept in this browser. */
export function useViewOrder<T>(name: string, items: T[], idOf: (item: T) => string) {
  const [order, setOrder] = useState<string[]>(() => loadOrder(name));
  const ordered = applyOrder(items, order, idOf);

  const move = useCallback(
    (fromId: string, toId: string) => {
      const current = applyOrder(items, order, idOf).map(idOf);
      const next = moveItem(current, fromId, toId);
      setOrder(next);
      saveOrder(name, next);
    },
    [items, order, idOf, name]
  );

  const reset = useCallback(() => {
    setOrder([]);
    saveOrder(name, []);
  }, [name]);

  return { ordered, move, reset, arranged: order.length > 0 };
}
