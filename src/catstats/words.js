// The stats card's words. The everyday and Clan word sets share these six names (spec 8); a set that wants others
// can put them in its PHRASES later. Plain text: nothing here is a series word.
export const STAT_NAMES = Object.freeze({ speed: 'Speed', agility: 'Agility', stealth: 'Stealth', senses: 'Senses', courage: 'Courage', heart: 'Heart' });
export const STAT_EMOJI = Object.freeze({ speed: '💨', agility: '🐾', stealth: '🤫', senses: '👃', courage: '🦁', heart: '💗' });
export const CARD_WORDS = Object.freeze({
  label: 'My cat’s stats',
  trialReady: 'Trial ready!',
  /** @param {string} name @param {number} stars @returns {string} */
  starsAria: (name, stars) => `${name}: ${stars} stars`,
  /** @param {string} name @param {string} stat @param {number} level @returns {string} */
  nextAria: (name, stat, level) => `Next skill: ${name}, at ${stat} ${level} stars`,
});
// The one card for a child who played before the stats had effects: what her cat's stars give her already
// (src/game/bornskills.js, which joins the skill names).
export const BORN_WORDS = Object.freeze({
  kicker: 'YOUR CAT’S STARS',
  name: 'Ready from the start',
  /** @param {string} list @returns {string} */
  effect: (list) => `Your cat’s stars give her ${list}.`,
});
