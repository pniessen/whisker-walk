// The words and pictures of the walking screen's skill badges. A lazy file: they join the phrase
// table (src/clanphrases.js, addPhrases) when the badge strip's chunk arrives, so the start-up
// download does not carry them. The lines are the same in every word set (a skill's name is its
// own word, src/skills.js); a set that needs different wording puts the id in its PHRASES and that
// wins. Both sets are checked by test/skillbadges.test.js.

// One picture per skill id, in catalog order. test/skillbadges.test.js fails if a skill has none.
export const ICONS = Object.freeze({
  'spring-paws': '🦘',
  'long-zoomies': '💨',
  'fence-runner': '🚧',
  'sea-legs': '🌊',
  'tightrope-tail': '🎪',
  'long-leap': '🏹',
  'twitchy-nose': '👃',
  'night-eyes': '🌙',
  'whisker-sense': '🐱',
  charmer: '💕',
  'far-call': '📣',
  'gift-paws': '🎁',
  'sure-claws': '🧗',
  'big-swat': '💥',
});

// What each skill DOES, in plain words for a child: the toast a badge tap shows (the name stays on the Skills sheet and in the
// badge's spoken label). One line per skill id, present tense, short. test/skillbadges.test.js fails if a skill has none.
export const DOES = Object.freeze({
  'spring-paws': 'You can now jump higher and reach higher perches',
  'long-zoomies': 'Your zoomies now last longer and come back faster',
  'fence-runner': 'You can now hop along fences without touching the ground',
  'sea-legs': 'You can now swim out into deep water',
  'tightrope-tail': 'You can now walk thin planks and lines steadily',
  'long-leap': 'You can now leap across wide gaps between roofs',
  'twitchy-nose': 'Your nose can now smell the nearest treat',
  'night-eyes': 'Your eyes can now see better at dusk',
  'whisker-sense': 'Your whiskers can now feel hidden things nearby',
  charmer: 'You can now make new friends faster',
  'far-call': 'Your long meow can now call friends from far away',
  'gift-paws': 'You can now leave a gift for others to find',
  'sure-claws': 'You can now climb almost anything',
  'big-swat': 'Your swat can now knock over a whole pile at once',
});

export const LINES = Object.freeze({
  'skillbadge.does': (/** @type {keyof typeof DOES} */ id) => DOES[id] ?? '',
  'skillbadge.row': 'Skills earned',
  'skillbadge.aria': (/** @type {string} */ name) => `${name}, a skill you earned`,
  'skillbadge.more': (/** @type {number} */ n) => `${n} more ${n === 1 ? 'skill' : 'skills'}. See them in Menu → Skills.`,
  'skillbadge.moreAria': (/** @type {number} */ n) => `${n} more earned ${n === 1 ? 'skill' : 'skills'}`,
});
