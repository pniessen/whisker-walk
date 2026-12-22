// DEFAULT: OFF. ?postcards=1 turns the Postcard Album on: a passport stamp opens into a postcard (src/postcards.js) and the walk-end
// card says "A new stamp and postcard". Off, the passport and the walk-end card are exactly what they were. Read at call time.
// UNDO: remove the switch (the card is derived from state.walks and writes nothing, so there is nothing to clean up).
/** @type {boolean | null} */ let forced = null;
export function postcardsOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('postcards') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setPostcards(value) {
  forced = value === null || value === undefined ? null : !!value;
}
