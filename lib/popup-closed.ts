'use client';

import { useEffect } from 'react';

const EVENT = 'gw:popup-closed';

/** A list stays mounted under a pop-up, so it is told when to fetch again. */
export function announcePopupClosed() {
  window.dispatchEvent(new Event(EVENT));
}

export function useAfterPopup(refresh: () => void) {
  useEffect(() => {
    window.addEventListener(EVENT, refresh);
    return () => window.removeEventListener(EVENT, refresh);
  }, [refresh]);
}
