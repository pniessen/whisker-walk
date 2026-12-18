// The words only the map's picture card says. They join the phrase table when its lazy chunk (card.js) arrives, so the
// map's own chunk stays under its ceiling. Like words.js they name no clan, place or series word.
export const CARD_LINES = Object.freeze({
  'wwm.go': 'Go here',
  'wwm.open': (/** @type {number} */ n) => `Open for ${n} 🐾`,
  'wwm.close': 'Close',
  'wwm.new': 'Something new here',
  'wwm.alldone': 'All done here',
  'wwm.canopen': 'You can open this',
  'wwm.story': 'Story',
  'wwm.jobs': 'Jobs',
  'wwm.finds': 'Finds',
  'wwm.story.begun': 'to find',
  'wwm.story.done': 'told',
  'wwm.walks': (/** @type {number} */ n) => (n === 1 ? '1 walk' : `${n} walks`),
  'wwm.announce.open': (/** @type {string} */ name) => `${name} is open`,
  'wwm.announce.locked': (/** @type {string} */ name) => `${name} is locked`,
  'wwm.announce.canopen': (/** @type {string} */ name, /** @type {number | undefined} */ price) => `${name} can open${price !== undefined ? ` for ${price} 🐾` : ''}`,
});
