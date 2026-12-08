// The words of the pick card's help (src/ui/pickhelp.js): the quick questions, the sniff beat and the suggestion.
// A lazy file: these lines join the phrase table (src/clanphrases.js, addPhrases) when pickhelp.js arrives, so the
// start-up download does not carry them. They never say the group word themselves (the suggestion names the group
// by its own name), so they read the same in every word set; a set that wants its own wording puts the id in its
// PHRASES and that wins.
export const LINES = Object.freeze({
  'pickhelp.quiz': '🤔 Help me choose',
  'pickhelp.sniff': 'Not sure? Let my cat sniff one out',
  'pickhelp.step': (/** @type {number} */ n, /** @type {number} */ of) => `Question ${n} of ${of}`,
  'pickhelp.q.land': 'Water or trees?',
  'pickhelp.q.land.a': '💧 Water',
  'pickhelp.q.land.b': '🌲 Trees',
  'pickhelp.q.way': 'Sneaky or brave?',
  'pickhelp.q.way.a': '🤫 Sneaky',
  'pickhelp.q.way.b': '🦁 Brave',
  'pickhelp.q.spot': 'Cosy nook or big sky?',
  'pickhelp.q.spot.a': '🌼 Cosy nook',
  'pickhelp.q.spot.b': '🌬️ Big sky',
  'pickhelp.sniffing': 'Sniff, sniff...',
  'pickhelp.fit': (/** @type {string} */ name) => `You'd fit in with ${name}!`,
  'pickhelp.join': (/** @type {string} */ name) => `Join ${name}`,
  'pickhelp.other': 'Pick a different one',
});
