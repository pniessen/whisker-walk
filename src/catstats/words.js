// The stats card's words. The everyday and Clan word sets share these six names (spec 8); a set that wants others
// can put them in its PHRASES later. Plain text: nothing here is a series word.
export const STAT_NAMES = Object.freeze({ speed: 'Speed', agility: 'Agility', stealth: 'Stealth', senses: 'Senses', courage: 'Courage', heart: 'Heart' });
export const STAT_EMOJI = Object.freeze({ speed: '💨', agility: '🐾', stealth: '🤫', senses: '👃', courage: '🦁', heart: '💗' });
// What each stat does in play today, one sentence for a child: a tooltip where there is a mouse or a keyboard, a
// list in the Skills sheet where there is no hover. Change it with the effect it describes (effects.js,
// milestones.js, skills.js).
export const STAT_HELP = Object.freeze({
  speed: 'More stars make your cat run faster, and 3 stars brings longer zoomies.',
  agility: 'Stars teach your cat new jumping, climbing and balancing tricks.',
  stealth: 'More stars let your cat get closer to little animals before they run, and sleeping cats wake more slowly.',
  senses: 'More stars help your cat find hidden things from further away.',
  courage: 'At 3 stars, dogs and puddles don’t bother your cat, and it can swim in deep water.',
  heart: 'Stars teach your cat friendship tricks, like making friends faster.',
});
export const HELP_TITLE = 'What the stars mean';
export const CARD_WORDS = Object.freeze({
  label: 'My cat’s stats',
  skills: 'Skills', // the card's door to the Skills sheet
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
