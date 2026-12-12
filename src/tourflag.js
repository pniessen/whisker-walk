// DEFAULT: OFF (?tour=1 turns it on). Juniper's tour balloon, the way to World Tour stops (src/tour/, all lazy chunks).
// Tiny on purpose: it is in the start-up download. `tourSeam` is where the lazy parts meet: the controller fills in `open` (the
// stop card) and a card or flight that is up fills in `close` (the home screen's Back and Escape, ui/homenav.js).
// Read at call time, never at import time.
/** @type {{ open: (() => void) | null, close: (() => void) | null }} */
export const tourSeam = { open: null, close: null };

export function tourOn() {
  try {
    return /[?&]tour=1\b/.test(globalThis.location?.search ?? '');
  } catch {
    return false;
  }
}
