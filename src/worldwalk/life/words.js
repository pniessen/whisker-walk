// The words of the living map's zoom levels (regions.js) and gate reveal (../reveal.js). They arrive with those lazy chunks
// (addPhrases). They name no clan or series word (a place's name comes from the word tables), so they are the same in every word set.
export const LINES = Object.freeze({
  'wwm.regions': 'Parts of the map',
  'wwm.region.hills': 'Hills',
  'wwm.region.east': 'Wild east',
  'wwm.region.town': 'Town',
  'wwm.region.woods': 'Woods & river',
  'wwm.region.shore': 'Shore',
  'wwm.region.moon': 'Moon',
  'wwm.region.tally': (/** @type {number} */ open, /** @type {number} */ all) => `${open}/${all} open`,
  'wwm.region.label': (/** @type {string} */ name, /** @type {number} */ open, /** @type {number} */ all) => `${name}: ${open} of ${all} places open`,
  'wwm.reveal': (/** @type {string} */ one, /** @type {string | undefined} */ two) => `Now open: ${two ? `${one} and ${two}` : one}!`,
});
