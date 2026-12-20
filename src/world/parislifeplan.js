// =============================================================================
// THE ZINC QUAYS: THE LIFE PLAN (slice 2 data). Where each creature stands or wanders, where each job or
// errand starts and ends, the ambient sound spots, and the count and timing numbers the spec gives: pure
// data and pure functions (no DOM, no THREE, no imports except the slice 1 plan file). The cast is animals
// only (the spec's section 8): Zinc the booksellers' cat (named in the spec), the pigeons (friends, never
// hunted), a baker's cat on the bakery step, and a pair of sparrows. No people anywhere. Every point is
// { x, z }, inside the bounds, off every collider, out of water, and on ground the cat can walk to (or
// within 2 m of an object's edge). No real names of people, no real writing, nothing the spec's respect
// section rules out (no real place/street/building name, no logo, no flag; the tower stays a plain unlit
// card). Slice 2 has no story and no words, so none are invented here: the "Zinc's Postcards" arc is slice
// 3's (including the bread-to-the-roof job, whose roof-garden target is reached by leaps, not on foot), and
// its postcards and the lamp show are a later slice's business.
// =============================================================================

import { PARIS_BOUNDS, PARIS_SPAWN, BOXES, inWater, onPath, pathGap, quaysColliders } from './parisplan.js';

const freeze = Object.freeze;

// ---- the cast (the spec's section 8): animals only. Each is a spot plus a short route as arrays of { x, z }. ----
/** Zinc: the booksellers' lead, a grey-blue cat with a white bib and a brass key on a red ribbon; he sleeps in the last box's open lid. Never hunts the pigeons. */
export const ZINC = freeze({
  spot: freeze({ x: 2.9, z: 3.6 }), // where he starts: on the towpath beside the last box's open lid, a step off the shelf
  route: freeze([[{ x: 2.9, z: 3.6 }, { x: 0, z: 3.6 }, { x: -1.8, z: 3.6 }]]), // his little pace: along the towpath past the row of boxes, back toward the shelf
  lid: freeze({ x: 2.9, z: 3.6 }), // the last box's open lid, watched from the dry towpath beside it: where he sleeps and keeps the boxes' key (the story's start, a later slice)
});
/** The pigeons: friends on the quay and the bridge (no hunt job); they are never chased or harmed. */
export const PIGEONS = freeze([
  freeze({ spot: freeze({ x: 0, z: 9 }), route: freeze([[{ x: 0, z: 9 }, { x: -4, z: 9 }]]) }), // the first: a short strut along the upper quay's spine
  freeze({ spot: freeze({ x: 5, z: 9 }), route: freeze([[{ x: 5, z: 9 }, { x: 2, z: 9 }]]) }), // the second: a couple of metres behind the first, on the same quay
  freeze({ spot: freeze({ x: 10, z: -5 }), route: freeze([[{ x: 10, z: -5 }, { x: 10, z: -3 }]]) }), // the third: on the footbridge's hump, a short turn (the mid-span look west)
]);
/** The baker's cat: on the bakery step (same rig as Zinc, one colour); it dozes by the door, never hunts. */
export const BAKER_CAT = freeze({
  spot: freeze({ x: -20, z: 23.5 }), // where it sits: a step off the square path, at the bakery's north face
  route: freeze([[{ x: -20, z: 23.5 }, { x: -20, z: 24.5 }]]), // its little turn: a step back toward the bakery door
});
/** The sparrows: a pair on the quay's west end; they hop and flit, never fed by the child. */
export const SPARROWS = freeze([
  freeze({ spot: freeze({ x: -30, z: 9 }), route: freeze([[{ x: -30, z: 9 }, { x: -28, z: 9 }]]) }), // the first sparrow: a short hop along the quay's west end
  freeze({ spot: freeze({ x: -28, z: 9 }), route: freeze([[{ x: -28, z: 9 }, { x: -30, z: 9.5 }]]) }), // the second sparrow: a metre behind the first, on the same stretch
]);

// ---- the jobs (the spec's section 7): existing step kinds only; start and end are dry, reachable ground ----
/** P2 "The right box" (search, carry): search the eight boxes for the one with the same coloured spine as the postcard in hand, carry it back. */
export const JOB_BOX = freeze({
  boxes: freeze([freeze({ x: -30, z: 3.6 }), freeze({ x: -25.3, z: 3.6 }), freeze({ x: -20.6, z: 3.6 }), freeze({ x: -15.9, z: 3.6 }), freeze({ x: -11.2, z: 3.6 }), freeze({ x: -6.5, z: 3.6 }), freeze({ x: -1.8, z: 3.6 }), freeze({ x: 2.9, z: 3.6 })]), // the eight boxes on the towpath beside the shelf: one holds the matching spine (a different one by day)
  end: freeze({ x: 0, z: 9 }), // the quay's spine: where the chosen box is carried back (a later slice's find)
});
/** P3 "The long loaf" (push, carry; needs-two push): two cats lean on the bakery cart and push it along the quay to the cafe; cut first if the owner wants two jobs. */
export const JOB_CART = freeze({
  start: freeze({ x: -20, z: 24.5 }), // the bakery cart: two cats lean on it here, at the bakery's north face
  end: freeze({ x: 16.5, z: -28 }), // the cafe terrace: the cart is pushed here, in the gap between the two table rows
});

// ---- the ambient sound spots: the quay, the towpath, the bridge, the garden, the square ----
/** Where the ambient sounds live: the book quay, the towpath, the footbridge, the carousel garden, the square. */
export const SOUND_SPOTS = freeze([
  freeze({ x: 0, z: 9, kind: 'quay' }), // the book quay: the spine's ordinary sounds under the plane trees
  freeze({ x: -4, z: 3.6, kind: 'towpath' }), // the towpath: water at the mooring rings and the barge's creak
  freeze({ x: 10, z: -5, kind: 'bridge' }), // the footbridge's hump: the wind and the river below
  freeze({ x: -8, z: -23.5, kind: 'garden' }), // the carousel garden: the ride's music and the cafe terrace
  freeze({ x: 0, z: 26, kind: 'square' }), // the square: the bakery's step and the balloon's landing
]);

// ---- the count and timing numbers the spec gives ----
/** The cue and step timings the spec states (the cue language, the spec's sections 6 and 7); these are the only numbers slice 2 names. */
export const TIMING = freeze({
  headTurnSeconds: 10, // the head turn after 10 s on a story step (the spec's section 6, stage 1)
  pillarSeconds: 20, // the Pillar appears after 20 s without progress on a story step (the spec's section 6)
  stepMaxSeconds: 90, // each story step is child-sized, under about 90 s (the spec's section 6)
  jobPassSeconds: 120, // each job pass is about 2 minutes (the spec's section 7)
});
/** The cast counts the spec names (the spec's section 8): how many of each animal, so a later slice can place them. */
export const CAST_COUNTS = freeze({
  pigeons: 3, // the pigeons on the quay and the bridge (friends, never hunted)
  sparrows: 2, // a pair of sparrows on the quay's west end
  boxes: 8, // the eight booksellers' boxes on the towpath beside the shelf
});
