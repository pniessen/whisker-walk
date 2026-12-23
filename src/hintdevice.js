// Device-only hint counts: a hint that is counted on this device and never on
// the save (a `device: true` row in src/hints.js). The count lives in this
// device's localStorage under one key, as JSON { id: count }. Nothing is
// uploaded, and the save format does not change. Each player on a device has
// their own scoped storage (src/players.js), so each keeps their own count.
// When storage is missing or refuses to work, the count is kept in memory for
// this page only.

import { HINT_COUNT_MAX } from './hints.js';

export const DEVICE_HINTS_KEY = 'ww.hints';

/** @param {() => Storage | null | undefined} [getStorage] @returns {{ count: (id: string) => number, countUp: (id: string) => number }} */
export function createDeviceHints(getStorage = () => /** @type {Storage | undefined} */ (globalThis.localStorage)) {
  /** @type {Record<string, number>} */
  let memory = {};
  /** @returns {Record<string, number>} */
  const read = () => {
    try {
      const raw = getStorage()?.getItem(DEVICE_HINTS_KEY);
      const got = raw ? JSON.parse(raw) : null;
      return got && typeof got === 'object' ? got : {};
    } catch { return { ...memory }; }
  };
  /** @param {Record<string, number>} counts */
  const write = (counts) => {
    memory = counts;
    try { getStorage()?.setItem(DEVICE_HINTS_KEY, JSON.stringify(counts)); } catch { /* memory only */ }
  };
  return {
    /** @param {string} id */
    count(id) {
      const n = Number(read()[id]);
      return Number.isFinite(n) ? Math.max(0, Math.min(HINT_COUNT_MAX, n)) : 0;
    },
    /** @param {string} id */
    countUp(id) {
      const counts = read();
      const next = Math.min(HINT_COUNT_MAX, (Number(counts[id]) || 0) + 1);
      counts[id] = next;
      write(counts);
      return next;
    },
  };
}
