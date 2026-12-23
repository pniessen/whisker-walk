// The Himalayan Trail postcard (the Postcard Album's shape, docs/superpowers/specs/2026-12-10-postcard-album-design.md; spec section 7): facts about mountains and animals, one thing to look for.
// FLAGGED: nothing here has been checked against a source (the session that wrote it did not look one up). Check it against a reliable source before any card carries it. It names no peak, no people and no
// practice: the spec's line about the Sherpa waits for a Sherpa or a subject expert to read it, and its line about strings of cloth stays off (the spec's default).
export const POSTCARD = Object.freeze({
  title: 'A postcard from the high trail',
  fact: 'The world’s highest mountains stand in this range.',
  animal: 'A yak is a shaggy mountain animal that carries loads where the air is thin, and high villages keep yaks.',
  lookFor: 'Sit by the bench before the bridge and look across at the far rock: who is looking back?',
  flagged: 'check against a reliable source',
  where: 'a geography reference for the mountains, an animal reference for the yak',
  sources: Object.freeze(/** @type {string[]} */ ([])),
});
export const POSTCARD_LINES = Object.freeze([POSTCARD.fact, POSTCARD.animal, POSTCARD.lookFor]);
export const POSTCARD_AFTER_S = 6;
