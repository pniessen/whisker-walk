// The page's localStorage, or an in-memory stand-in when the browser will not give it out.
//
// Reading `window.localStorage` itself can throw (a SecurityError: cookies blocked, a sandboxed frame, some
// embedded web views), and main.js reads it while it is still loading, before any code that guards its own
// reads. One read here, in a try, and everything below gets a working store: this session's saves live in memory
// and are gone at reload, which is what a private window already does. Pure and tiny: it sits in the start-up chunk.

import { installQuotaGuard } from './quotaguard.js';

/** An in-memory store with the parts of Storage the game uses. */
export function memoryStorage() {
  /** @type {Map<string, string>} */
  const map = new Map();
  return {
    get length() { return map.size; },
    key: (/** @type {number} */ i) => [...map.keys()][i] ?? null,
    getItem: (/** @type {string} */ k) => (map.has(String(k)) ? /** @type {string} */ (map.get(String(k))) : null),
    setItem: (/** @type {string} */ k, /** @type {unknown} */ v) => { map.set(String(k), String(v)); },
    removeItem: (/** @type {string} */ k) => { map.delete(String(k)); },
    clear: () => { map.clear(); },
  };
}

/**
 * safeStorage(win) -> win.localStorage, or a memoryStorage() if reading the property throws or gives nothing.
 * @param {{ localStorage?: Storage } | undefined} [win]
 * @returns {Storage}
 */
export function safeStorage(win = typeof window === 'undefined' ? undefined : window) {
  try {
    const s = win?.localStorage;
    if (s) { installQuotaGuard(s); return s; }
  } catch { /* SecurityError: fall through to the in-memory store */ }
  return /** @type {Storage} */ (/** @type {unknown} */ (memoryStorage()));
}
