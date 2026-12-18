// The table map's words (a lazy file: they join the phrase table when the table's chunk arrives). They name no clan, place or
// series word, so they are the same in every word set.
export const TABLE_LINES = Object.freeze({
  'wwm.table.hint': 'Tap a place to walk there. Two fingers zoom and look around. Hold Go to start.',
  'wwm.table.hold': 'Hold a moment',
  'wwm.table.here': (/** @type {string} */ name) => `${name} is here`,
});
