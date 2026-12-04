// THE OLD HOUSE STORY, EVERY LINE IT SAYS (lazy story chunk). Plain words, the same in both word sets. Guidance is in the world; a line here only says
// again, for a muted device, what the world has just done, or answers the child's own act.
export const NAME = 'Old Thimble';

const PLACES = Object.freeze({
  hall: 'in the hall', library: 'in the library', parlour: 'in the parlour', kitchen: 'in the kitchen',
  bedroom: 'in the bedroom', upstairs: 'upstairs', attic: 'in the attic', cellar: 'in the cellar',
});

export const WORDS = Object.freeze({
  hint: (/** @type {string} */ where) => `${NAME} turns her ears: something ${PLACES[/** @type {keyof typeof PLACES} */ (where)] ?? 'in the house'} is still waiting.`,
  purr: `${NAME} purrs.`,
  look: 'E — look at the drawing',
  wake: `E — wake ${NAME}`,
  away: 'E — put the drawing away',
  wrong: `Not that corner. ${NAME} mews: the drawing is back on her cushion.`,
  solved: 'Yes! This is the corner.',
  latched: 'E — try the little door',
  stuck: 'It is latched on the other side.',
  below: 'A tiny meow comes back from far below.',
  lift: 'E — lift the latch',
  done: `The latch lifts! By it is one more drawing: a small child and a grey cat. The artist’s friend was ${NAME}.`,
  close: 'OK',
  card: 'A drawing',
  finish: 'Old Thimble’s drawings',
});
