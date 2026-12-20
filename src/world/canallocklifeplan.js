// The Canal Lock — slice 2 LIFE plan: where each creature and person stands or wanders, and the ambient sound spots.
// PURE DATA. Imports only the slice 1 plan file (src/world/canallockplan.js); never copies its numbers.
// North is -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random.
// ASCII map (N up). The towpath is the spine, the lock climbs in the middle:
//
//   N ---------------------------------------------- S
//   |  upper pound x -8..56, z -8..2   swing bridge (34)  cottage (48,14)
//   |  lock gates x -8 (lower) and x +7 (upper)   shed (40,12)  boatyard (40,8)
//   |  towpath z 4 (the spine)   windlass posts (0,6) (-8,6) (7,6)
//   |  lower pound x -60..-8, z -8..2   boat Wren (-35,-3)   weir footbridge (-22)
//   |  meadow path x -52   spawn (-52,28)
//   S ---------------------------------------------- S
//
// Cultural care (spec sections 0, 1 and 11 are binding): the place is our own invention: an
// English-style canal in general, no real canal, lock, boat or brand. No real people or family
// names. The "Boat That Must Reach the Top" arc (spec section 7) is slice 3's STORY, not this
// file's: no story, words or beats here.
import {
  CANALLOCK_BOUNDS, CANALLOCK_SPAWN, POUNDS, LOCK, STAIRS, TOWPATH, WREN, WEIR, FOOTBRIDGE,
  SWING_BRIDGE, COTTAGE, BOATYARD, SHED, WINDLASS_POSTS, PATHS, pathGap, onPath, inWater,
  canalLockColliders, reeds, willows, CANALLOCK_POIS,
} from './canallockplan.js';
const freeze = Object.freeze;
// ---- Tansy: the cottage cat, keeps the lock with the keeper; she purrs at the keeper's door (spec section 1, section 7) ----
/** Tansy: the cottage cat, a spot at the cottage's garden gate plus a short wander. { x, z } metres. */
export const TANSY = freeze({
  spot: freeze({ x: COTTAGE.x - 3, z: COTTAGE.z - 4 }), // at the cottage's garden gate, on the garden path
  route: freeze([ // a short wander about the gate
    freeze({ x: COTTAGE.x - 4, z: COTTAGE.z - 5 }),
    freeze({ x: COTTAGE.x - 5, z: COTTAGE.z - 4 }),
  ]),
});
// ---- The keeper: the lock-keeper (a person from the people kit); in a solo walk the keeper always arrives within the set wait, so a solo walk is never stuck (spec section 1, section 4, section 11) ----
/** The keeper: a spot at the cottage's door plus a short walk to the lock. { x, z } metres. */
export const KEEPER = freeze({
  spot: freeze({ x: COTTAGE.x - 2, z: COTTAGE.z - 3 }), // at the cottage's door, on the garden path
  route: freeze([ // a short walk from the door toward the lock
    freeze({ x: COTTAGE.x - 4, z: COTTAGE.z - 4 }),
    freeze({ x: COTTAGE.x - 6, z: COTTAGE.z - 5 }),
  ]),
});
// ---- Ducks: six ducks keep the edges of the canal; they are fed and follow along the edge (spec section 1, section 4). The life check needs dry ground, so the ducks stand on the towpath's south bank, just off the water, not in it. ----
/** Each duck: a spot on the towpath's south bank by the water plus a short paddle. { x, z } metres. */
export const DUCKS = freeze([
  freeze({ spot: freeze({ x: WREN.x - 4, z: TOWPATH.z - 0.5 }), route: freeze([freeze({ x: WREN.x - 3, z: TOWPATH.z - 1 }), freeze({ x: WREN.x - 5, z: TOWPATH.z - 1 })]) }), // a duck by the moored boat, on the bank
  freeze({ spot: freeze({ x: WREN.x + 2, z: TOWPATH.z - 0.5 }), route: freeze([freeze({ x: WREN.x + 3, z: TOWPATH.z - 1 }), freeze({ x: WREN.x + 1, z: TOWPATH.z - 1 })]) }), // a duck east of the boat, on the bank
  freeze({ spot: freeze({ x: -45, z: TOWPATH.z - 0.5 }), route: freeze([freeze({ x: -44, z: TOWPATH.z - 1 }), freeze({ x: -46, z: TOWPATH.z - 1 })]) }), // a duck at the west end, on the bank
  freeze({ spot: freeze({ x: -30, z: TOWPATH.z - 0.5 }), route: freeze([freeze({ x: -29, z: TOWPATH.z - 1 }), freeze({ x: -31, z: TOWPATH.z - 1 })]) }), // a duck at the pound's middle, on the bank
  freeze({ spot: freeze({ x: -15, z: TOWPATH.z - 0.5 }), route: freeze([freeze({ x: -14, z: TOWPATH.z - 1 }), freeze({ x: -16, z: TOWPATH.z - 1 })]) }), // a duck east of the pound, on the bank
  freeze({ spot: freeze({ x: -50, z: TOWPATH.z - 0.5 }), route: freeze([freeze({ x: -49, z: TOWPATH.z - 1 }), freeze({ x: -51, z: TOWPATH.z - 1 })]) }), // a duck at the west, on the bank
]);
// ---- A fishing heron that freezes as she passes (a small critter from src/critters.js, the Farm's pond ducks come from there) (spec section 4) ----
/** The heron: a spot on the lower pound's south bank that freezes as she passes. { x, z } metres. */
export const HERON = freeze({ x: -40, z: TOWPATH.z - 1.2 }); // on the bank, between the boat and the west end
// ---- Ambient sound: the canal's quiet morning — the weir's trickle, the towpath's footsteps, the lock's clank, the ducks' paddling, the heron's stillness (spec section 1, section 4, section 11) ----
/** The ambient sound spots: the weir, the towpath, the lock, the cottage garden and the boatyard. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: WEIR.x, z: TOWPATH.z }), // the weir's trickle, at the footbridge
  freeze({ x: LOCK.gates[0].x, z: TOWPATH.z }), // the lock's clank, at the lower gate
  freeze({ x: COTTAGE.x - 3, z: COTTAGE.z - 4 }), // the cottage garden, by the gate
  freeze({ x: BOATYARD.x, z: BOATYARD.z }), // the boatyard's moorings
  freeze({ x: SWING_BRIDGE.x, z: TOWPATH.z }), // the swing bridge, at the upper pound
]);
// ---- Counts the spec's life section names (spec section 1, section 11) ----
export const LIFE_COUNTS = freeze({ tansys: 1, keepers: 1, herons: 1, ducks: 6 });
