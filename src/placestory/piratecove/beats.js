// OLD MARROW'S MAP (Pirate Cove's story, slice 3, section 5 of docs/superpowers/specs/2026-12-10-pirate-cove-design.md; a lazy chunk on the place story host, docs/story-host.md; behind ?piratecove=1 with the world).
// Nobody speaks and nobody is seen: Old Marrow, a retired sailor, left a bench, a hat on a post, a carved gull and a map, and the gulls in their paper hats look where the next cross is (a little bubble floats
// over it). The beats in order, always ending well (no danger, no chase, no loss, no weapon, no flag; a missed day costs nothing):
//   1 MAP   find the old map on the chart table on the ship's deck: the three red crosses on it come alight        2 X1  cross one, in the sand by the biggest tide pool (a shell)
//   3 X2    cross two, on the deck beside the glowing hatch (a brass button)      4 X3  cross three, on the lookout stack's top, over the rope bridge (a gold coin; a picture board for whoever follows the gulls)      5 TOLD
// The ship has no cabin yet (the layout's deck is solid, with a lit hatch rim and no hole), so the cabin's two moments, the map on the table and cross two under it, happen on the deck beside the hatch.
// As data and pure functions (no THREE, no clock, no saved field): the three finds are shown on the old bench and are not kept.
import { SHIP, BENCH, LOOKOUT_STACK, GULL_STACK, GULL_RAMP, BRIDGE, TIDE_POOLS, bridgeAt } from '../../world/piratecoveplan.js';
import { GULLS } from '../../world/piratecovelifeplan.js';

export const BEAT = Object.freeze({ MAP: 1, X1: 2, X2: 3, X3: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const TABLE = Object.freeze({ x: -2.4, z: -5.2, r: 0.55 }); // the chart table on the ship's deck, by the stern end, with the old map on it
export const TABLE_REACH = 2.4;
/** The three crosses, in the map's order: the sand by the biggest pool, the deck by the hatch, the lookout stack's top. */
export const X_SPOTS = Object.freeze([pt(TIDE_POOLS[0].x + 0.5, TIDE_POOLS[0].z + 3.4), pt(SHIP.x + 0.6, SHIP.hatch.z - 1.6), pt(LOOKOUT_STACK.x + 1.6, LOOKOUT_STACK.z - 1.5)]);
export const X_REACH = 1.9;
export const BARREL = Object.freeze({ x: LOOKOUT_STACK.x, z: LOOKOUT_STACK.z, r: 0.7 }); // the lookout barrel's mast, in the middle of the stack's top
export const BOARD = Object.freeze({ x: LOOKOUT_STACK.x + 1.8, z: LOOKOUT_STACK.z + 1.4, r: 0.4 }); // the picture board: "for whoever follows the gulls"
export const POST = Object.freeze({ x: BENCH.x + 1.6, z: BENCH.z, r: 0.2 }); // the hat on a post, with the carved gull, beside the old bench
/** Where the three finds lie on the bench's seat (shell, button, coin). */
export const BENCH_SPOTS = Object.freeze([pt(BENCH.x - 0.45, BENCH.z), pt(BENCH.x, BENCH.z), pt(BENCH.x + 0.45, BENCH.z)]);
export const BENCH_Y = 0.56;
export const RAIL_MID = (() => { const s = (GULL_STACK.top + BRIDGE.len - LOOKOUT_STACK.top) / 2, c = bridgeAt(s), ux = (BRIDGE.toX - BRIDGE.fromX) / BRIDGE.len, uz = (BRIDGE.toZ - BRIDGE.fromZ) / BRIDGE.len; return Object.freeze({ x: c.x - uz, z: c.z + ux, s }); })(); // a rail post's place, mid-bridge (the rails stand 1 m off the centre line): the gull on the rail
/** Way-points of the third cross: the boardwalk's foot on the sand, the gull stack's top (where the bridge starts), the bridge's middle. */
export const BOARDWALK_FOOT = pt(GULL_RAMP.x, GULL_RAMP.z0 + 1);
export const X3_VIA = Object.freeze([BOARDWALK_FOOT, pt(GULL_STACK.x, GULL_STACK.z + 1), pt(RAIL_MID.x, RAIL_MID.z)]);
export const BRIDGE_LEAD = Object.freeze({ s0: GULL_STACK.top, s1: BRIDGE.len - LOOKOUT_STACK.top, half: 0.8 });
/** The crew gull that calls at each beat (the life's three fixed posts: the deck, the stack's foot, the dock). */
export const CALLERS = Object.freeze({ [BEAT.MAP]: GULLS[0], [BEAT.X1]: GULLS[2], [BEAT.X2]: GULLS[0], [BEAT.X3]: GULLS[1], [BEAT.TOLD]: GULLS[0] });
export const SPOTS = Object.freeze({ TABLE, X1: X_SPOTS[0], X2: X_SPOTS[1], X3: X_SPOTS[2], BARREL, BOARD, POST });

/** True while she is on the rope bridge's planks (between the two tops, within 0.8 m of its centre line, up on the planks). */
export function onBridge(/** @type {{ x: number, z: number }} */ p, /** @type {number} */ y) {
  const ux = (BRIDGE.toX - BRIDGE.fromX) / BRIDGE.len, uz = (BRIDGE.toZ - BRIDGE.fromZ) / BRIDGE.len, dx = p.x - BRIDGE.fromX, dz = p.z - BRIDGE.fromZ;
  const s = dx * ux + dz * uz, side = Math.abs(-dx * uz + dz * ux);
  return s >= BRIDGE_LEAD.s0 && s <= BRIDGE_LEAD.s1 && side <= BRIDGE_LEAD.half && y >= GULL_STACK.h - 0.2;
}

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ map: boolean, found: boolean[] }} */ d) {
  if (beat === BEAT.MAP && d.map) return BEAT.X1;
  if (beat === BEAT.X1 && d.found[0]) return BEAT.X2;
  if (beat === BEAT.X2 && d.found[1]) return BEAT.X3;
  if (beat === BEAT.X3 && d.found[2]) return BEAT.TOLD;
  return beat;
}
