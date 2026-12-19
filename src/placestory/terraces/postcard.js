// The Andean Terraces postcard (the Postcard Album's shape, docs/superpowers/specs/2026-12-10-postcard-album-design.md): one fact about nature and objects, one thing to look for.
// FLAGGED: nothing here has been checked against a source (the session that wrote it had no web access). Check it against a reliable source before any card carries it. It makes no claim about a real
// culture or people, names no real place and copies no monument.
export const POSTCARD = Object.freeze({
  title: 'A postcard from the terraces',
  fact: 'On a steep mountainside, farmers build flat steps of stone called terraces, so that crops can grow on level ground.',
  lookFor: 'Look for the plank bridge on the third terrace, and the llama family in the pen above it.',
  flagged: 'check against a reliable source',
  where: 'a geography or farming reference on terrace farming',
  sources: Object.freeze(/** @type {string[]} */ ([])),
});
export const POSTCARD_LINES = Object.freeze([POSTCARD.fact, POSTCARD.lookFor]);
