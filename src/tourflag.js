// DEFAULT: ON for everyone in a browser; ?tour=0 turns it off. Juniper's tour balloon, the way to World Tour stops (src/tour/, all lazy chunks).
// Tiny on purpose: it is in the start-up download. `tourSeam` is where the lazy parts meet: the controller fills in `open` (the
// stop card) and a card or flight that is up fills in `close` (the home screen's Back and Escape, ui/homenav.js).
// UNDO: change the return line below back to `/[?&]tour=1\b/.test(...)` (the old default, ON only with ?tour=1).
// Without an address bar (node tests) it stays off. Read at call time, never at import time.
/** @type {{ open: (() => void) | null, close: (() => void) | null }} */
export const tourSeam = { open: null, close: null };

export function tourOn() {
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && !/[?&]tour=0\b/.test(search);
  } catch {
    return false;
  }
}
