// Where a found board waits, by area (design 2026-12-10): two each, so a partner can ride too. `x`, `z` the board's middle, `lean` the way its nose points while it stands
// propped (here against a lamp post, from the north side, so its face shows to a cat coming down the street), `heading` the way it rolls once she is on it. Task 4 fills the other areas.
/** @typedef {{ x: number, z: number, lean: number, heading: number }} SkateSpot */
export const SKATE_SPOTS = /** @type {Readonly<Record<'neighborhood' | 'market' | 'docks' | 'fair', readonly SkateSpot[]>>} */ (Object.freeze({
  neighborhood: Object.freeze([
    Object.freeze({ x: 3, z: -9.78, lean: Math.PI, heading: 0 }),
    Object.freeze({ x: -3, z: 10.22, lean: Math.PI, heading: 0 }),
  ]),
  market: Object.freeze([]),
  docks: Object.freeze([]),
  fair: Object.freeze([]),
}));
