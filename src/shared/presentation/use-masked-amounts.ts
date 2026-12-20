'use client';

import { useSyncExternalStore } from 'react';

const KEY = 'mywallets:mask-amounts';
const EVENT = 'mywallets:mask-amounts';
// Fallback when storage is blocked (private mode): the setting lasts until reload.
let memory = false;

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange); // other tabs
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener('storage', onChange); };
}

function read() {
  try { return window.localStorage.getItem(KEY) === 'true'; } catch { return memory; }
}

/** "Ocultar montos" for the whole app: saved per browser and shared by every page and tab. */
export function useMaskedAmounts(): [boolean, (masked: boolean) => void] {
  const masked = useSyncExternalStore(subscribe, read, () => false);
  const setMasked = (value: boolean) => {
    memory = value;
    try { window.localStorage.setItem(KEY, String(value)); } catch { /* storage blocked: `memory` covers this page */ }
    window.dispatchEvent(new Event(EVENT));
  };
  return [masked, setMasked];
}
