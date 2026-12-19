// =============================================================================
// THE GREAT WALL: THE LIFE'S PLAN (slice 2). Where everything that lives or lights is: the lamps along the parapets, the beacons, the scroll's stand and shelves, the plate and the portcullis
// of the "needs two" gate, the magpie's perches, the hares' spots, the chimes and the pennants. Pure data and pure functions (no THREE, no clock, no Math.random); the plan's own numbers
// (greatwallplan.js) are the ground they stand on. Design: docs/superpowers/specs/2026-12-09-great-wall-design.md sections 3, 4 and 6.
// =============================================================================
import * as P from './greatwallplan.js';
import { RELAY } from './greatwallrelay.js';

const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the lamps: a lantern in the gap of every module's parapet, 26 columns, on both sides --------------------------------------------------
/** The x of each of the 26 lamp columns (the middle of each 4 m module of the wall). */
export const LAMP_XS = Object.freeze(Array.from({ length: RELAY.columns }, (_, i) => P.RIDGE.x0 + 2 + i * 4));
const FIRST_STRETCH = LAMP_XS.indexOf(P.TOWER_XS[0]); // the column of Tower 1: the stretches run east from each tower
/** Which stretch (0 to 2: from tower j toward the next) and slot a column is in, or null for the west end (only the finale lights it). @param {number} col */
export function stretchOf(col) {
  if (col < FIRST_STRETCH) return null;
  const j = Math.floor((col - FIRST_STRETCH) / RELAY.lampsPerStretch);
  return { stretch: Math.min(2, j), slot: col - FIRST_STRETCH - Math.min(2, j) * RELAY.lampsPerStretch };
}
/** The south parapet is open where the Gate's stair and the tower stairs join it: no lamp there. */
const southGap = (/** @type {number} */ x) => [P.GATE.x, ...P.TOWER_XS].some((g) => Math.abs(x - g) < 2.1);
/** @typedef {{ x: number, y: number, z: number, col: number, side: 0 | 1 }} Lamp */
/** Every lamp, north side first (the lite rung draws only those): sat in the gap of the parapet top. @returns {Lamp[]} */
export function lamps() {
  /** @type {Lamp[]} */ const out = [];
  for (const side of /** @type {const} */ ([0, 1])) {
    LAMP_XS.forEach((x, col) => { if (side === 0 || !southGap(x)) out.push({ x, y: r2(P.deckY(x) + P.DECK.parapetH + 0.2), z: P.PARAPET_Z[side], col, side }); });
  }
  return out;
}

// ---- the beacons and what stands on the towers -------------------------------------------------------------------------------------------
/** @param {number} i the tower, 0 to 2 */
export const beaconAt = (i) => P.platformCentre(P.TOWER_XS[i]);
/** The brazier's flame stands on its bowl (the bowl is drawn by greatwallparts.js tower()). */
export const FLAME_BASE = 0.95;
/** The shelf in the south-west corner of a tower's platform (towers 0 and 2 have one). */
export const shelfAt = (/** @type {number} */ i) => Object.freeze({ x: r2(P.TOWER_XS[i] - 1.75), z: 14.6, y: P.platformY(P.TOWER_XS[i]) });
export const SHELF_TOWERS = Object.freeze([0, 2]);
/** The scroll's stand at the Gate end of the deck, against the north parapet. */
export const STAND = Object.freeze({ x: r2(P.GATE.x + 3.5), z: -5.7, y: P.deckY(P.GATE.x + 3.5) });

/** How far she may be from a thing to use it (metres: generous, as the rest of the game's). */
export const REACH = Object.freeze({ beacon: 2.3, stand: 2.2, shelf: 2.2, magpie: 2.6, chimes: 2.6 });

// ---- the "needs two" gate on Tower 3's stair: the plate at the tower's foot (deck height), the portcullis across the stair, the mark beyond it --------------------
const T3 = P.TOWER_XS[2];
const stairY = (/** @type {number} */ z) => P.deckY(T3) + (P.TOWER.up * (z - P.TOWER.zFoot)) / (P.TOWER.zHead - P.TOWER.zFoot);
/** @typedef {import('../jobs/needstwo.js').Moment} Moment */
export const PLATE = Object.freeze({ x: T3 + 4, z: P.DECK.z, y: P.deckY(T3 + 4) });
export const PORTCULLIS = Object.freeze({ x: T3, z: 3.6, y: r2(stairY(3.6)), w: P.TOWER.stairW - 0.4, h: 2.3 });
export const BEYOND = Object.freeze({ x: T3, z: 7.4, y: r2(stairY(7.4)) });
/** @type {Moment} The moment, in the shape of the jobs' own rule (src/jobs/needstwo.js): `gate`, marks[0] the plate, marks[1] beyond the barrier. */
export const GATE_MOMENT = Object.freeze({ kind: 'gate', step: 1, hold: 0.4, marks: Object.freeze([{ x: PLATE.x, z: PLATE.z }, { x: BEYOND.x, z: BEYOND.z }]), at: { x: PORTCULLIS.x, z: PORTCULLIS.z } });

// ---- the magpie and the hares ---------------------------------------------------------------------------------------------------------------
/** Perches on the north parapet's crenels (nine, a stretch apart): she hops to the one farthest from the cat when the cat comes near, and never chases. */
export const PERCHES = Object.freeze(Array.from({ length: 9 }, (_, i) => { const x = P.RIDGE.x0 + 2 + (1 + i * 3) * 4 + 0.5; return Object.freeze({ x, y: r2(P.deckY(x) + P.DECK.parapetH + 0.42), z: P.PARAPET_Z[0] }); }));
/** Spots on the south shoulder for each hare (clear of every stair, tower, pine and the court). */
export const HARE_SPOTS = Object.freeze([
  Object.freeze([[-39, 6], [-33, 9.5], [-28, 5], [-36, 13]].map(([x, z]) => Object.freeze({ x, z }))),
  Object.freeze([[46, 7], [41, 12.5], [50, 4.5], [45, 16]].map(([x, z]) => Object.freeze({ x, z }))),
]);
export const SHY = Object.freeze({ magpie: 3.4, hare: 4.2 }); // metres at which each moves away

/** The spot of `spots` farthest from `from` (the first on a tie), skipping `not`; pure. @param {readonly { x: number, z: number }[]} spots @param {{ x: number, z: number }} from @param {number} not */
export function farthestSpot(spots, from, not) {
  let best = -1, bestD = -1;
  spots.forEach((s, i) => { if (i === not) return; const d = Math.hypot(s.x - from.x, s.z - from.z); if (d > bestD) { bestD = d; best = i; } });
  return best;
}

// ---- the chimes and the wind ------------------------------------------------------------------------------------------------------------------------
/** The wind chimes hang from the Gate's arch (the arch's lintel is drawn by greatwallparts.js gate()). */
export const CHIMES = Object.freeze({ x: P.GATE.x, y: P.shoulderY(P.GATE.x) + 4.2, z: P.GATE.zFoot + 0.4 + 0.75 });
/** The pennants: one on each south post of each tower (they flutter in the wind). */
export const PENNANTS = Object.freeze(P.TOWER_XS.flatMap((cx) => [-1, 1].map((s) => Object.freeze({ x: cx + s * (P.TOWER.platW / 2 + 0.05), y: P.platformY(cx) + 3.5, z: P.TOWER.platZ1 + 0.05 }))));
/** The gust, 0..1, a pure function of the walk's seconds (slow, with a stronger swell every minute or so); no random number. @param {number} t */
export function gustAt(t) {
  const u = Number.isFinite(t) ? t : 0;
  const g = 0.5 + 0.3 * Math.sin(u * 0.37) + 0.2 * Math.sin(u * 0.91 + 1.3) * Math.sin(u * 0.11);
  return g < 0 ? 0 : g > 1 ? 1 : g;
}
/** A gust that crosses up through this (from below) rings the chimes and breathes a soft wind. */
export const GUST_RING = 0.78;

// ---- the far towers the finale lights (the plan's cut-outs on the middle far ridge) ----------------------------------------------------------------------
export const FAR_GLOW = Object.freeze(P.FAR_TOWERS.map((x) => Object.freeze({ x, y: r2(P.ridgeCrest(1, x) + 3.4), z: P.FAR_RIDGES[1].z + 0.7 })));
