// Where a found board waits, by area (design 2026-12-10): two each, so a partner can ride too. `x`, `z` the board's middle, `lean` the way its nose points while it stands
// propped (here against a lamp post or a bunting pole), `heading` the way it rolls once she is on it, `back` how far toward `lean` the propped board is drawn from its spot
// (a post with a collider keeps her half a metre off it). SKATE_GROUND: what the board may roll on in each (boardworld.js).
/** @typedef {{ x: number, z: number, lean: number, heading: number, back?: number }} SkateSpot */
/** @typedef {'strips' | 'open' | 'trails'} SkateGround `strips`: the flat streets and pavements; `open`: all of it but water (cobbles, wet stone); `trails`: the trodden paths */
const spot = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ lean, /** @type {number} */ heading, back = 0) => Object.freeze({ x, z, lean, heading, back });
export const SKATE_SPOTS = /** @type {Readonly<Record<'neighborhood' | 'market' | 'docks' | 'fair', readonly SkateSpot[]>>} */ (Object.freeze({
  neighborhood: Object.freeze([spot(3, -9.78, Math.PI, 0), spot(-3, 10.22, Math.PI, 0)]),
  market: Object.freeze([spot(-5, 5.5, Math.PI, 0, 0.28), spot(5.5, 3.5, Math.PI, 0.3, 0.28)]), // against two of the square's lamps; the second rolls a little east, past the puddle ahead of it
  docks: Object.freeze([spot(0, -23.5, Math.PI, 0, 0.28), spot(4.5, -8, -Math.PI / 2, Math.PI / 2, 0.28)]), // both on her side of the canal (a board takes no bridge)
  fair: Object.freeze([spot(-2.5, 23, -Math.PI / 2, Math.PI, 0.28), spot(2.5, 13.4, Math.PI / 2, Math.PI, 0.28)]), // against two of the midway's poles
}));
export const SKATE_GROUND = /** @type {Readonly<Record<string, SkateGround>>} */ (Object.freeze({ neighborhood: 'strips', market: 'open', docks: 'open', fair: 'trails' }));
