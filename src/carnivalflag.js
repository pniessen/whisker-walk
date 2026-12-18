// CARNIVAL: Venice S5 "High water and masks" behind ?carnival=1 (default OFF; the owner turns it on after pictures).
// S5a High water, S5b Masks, S5c Kitten's run, S5d Glassmaker (four lazy stages, one per slice).
// Same pattern as venflag.js.
/** @type {boolean | null} */ let forced = null;
export function carnivalOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('carnival') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setCarnival(value) {
  forced = value === null || value === undefined ? null : !!value;
}
