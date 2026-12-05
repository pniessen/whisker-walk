// The one hook growth hangs on: progression.recordFeat (the award and traversal tally stream) and a passed trial
// call `feat`. The growth itself (grow.js) comes with the walk's lazy chunk and registers here, so start-up carries
// none of it. Import-free on purpose: a lazy chunk that imports save.js splits customcats.js out of start-up.
/** @typedef {import('../types/save.js').State} State */

export const growSeam = {
  feat: /** @type {((state: State, type: string, again?: boolean, key?: string) => void) | null} */ (null),
  /** The cat she walks (customcats.js walkedCatId, handed over by save.js). */
  walked: /** @type {(state: State) => string} */ (() => ''),
};
