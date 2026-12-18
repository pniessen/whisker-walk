// Granite Valley's story, "One Quiet Nap" (design 2026-12-10 section 5): pure rules, no THREE, no clock. Four stages; the saved step 0..4 is how many are told.
//   1 The Latch              she lifts the locker's latch (the life's gag runs) and Nib runs off with the jar
//   2 Hay on the Pillow      three bundles from the nap rock to the pikas' hay box
//   3 Fish for Two           three ripples in the falls pool, the basket, supper at the camp
//   4 The Fire Falls Picnic  up to the lookout, the rope, the glow, the spread shared (never with the trout), Bramwell naps with the pikas on him
// The record (src/placestory/save.js): step; flags (only turn on); slot[0] bundles delivered (3 bits), slot[1] ripples seen (3 bits), slot[2] the basket caught (0 or 1). The picnic itself is never saved: a walk that ends in it plays it again.
export const FLAG = Object.freeze({ LATCH: 1, HAY: 2, SUPPER: 4, PICNIC: 8 });
/** The stage that is open now (1..4), or 0 when the story is told. */
export const stageOf = (/** @type {number} */ step) => (step >= 0 && step < 4 ? step + 1 : 0);
const bits = (/** @type {number} */ n) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);

/** @param {{ step: number, flags: number, slot: number[] }} rec */
export function readState(rec) {
  const slot = rec.slot ?? [];
  return { step: Math.max(0, Math.min(4, rec.step | 0)), flags: rec.flags | 0, hay: (slot[0] ?? 0) & 7, ripples: (slot[1] ?? 0) & 7, caught: (slot[2] ?? 0) === 1 };
}
/** @typedef {ReturnType<typeof readState>} GraniteState */
export const slotsOf = (/** @type {GraniteState} */ s) => [s.hay, s.ripples, s.caught ? 1 : 0];
export const hayCount = (/** @type {{ hay: number }} */ s) => bits(s.hay);
export const rippleCount = (/** @type {{ ripples: number }} */ s) => bits(s.ripples);
