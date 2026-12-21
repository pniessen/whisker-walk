// Floating Market — slice 2 LIFE plan: where each seller and creature stands, the three
// authored cats, the birds, and the one ambient sound the spec names. PURE DATA. Imports
// only the slice 1 plan file (src/world/floatingmarketplan.js); never copies its numbers.
// North is -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random. ASCII map
// (N up; the canal runs east–west between the two banks):
//
//   N: the far bank: the back walk (its centre z -11); the stilt houses behind it
//        (the chime's house is the first one the plan's scatter places)
//   THE CANAL (z -9 to 9): the boats are pads, not ground; the bridge crosses at x 6.
//        The sellers' spots face their boats from the banks; the kingfisher faces the
//        mid-canal from the near bank; the duck family faces the scenery boats from
//        the back walk. Every spot sits on walkable ground; the water holds no point.
//   THE NEAR WALKWAY (planks z 9 to 12): the fruit and noodle sellers face their boats
//        from a step inside its water-side edge
//   THE BOARDING STEPS (x -24): the platform; the teacher cat rests on it until a new
//        player arrives (her one hop ahead is slice 2 code, not data)
//   S: the spawn on the plank lane at the steps
//
// Cultural care (spec sections 6 and 7 are binding): no gulls — that is the Docks; no flags
// or country names; no religion (no monks, shrines, offerings, flower garlands or lotus); no
// costume beyond everyday shirts and a plain sun hat or none (nothing the cat wears; the
// conical hat is not used); no bargaining or money jokes; no fish or animals for sale; no
// accent or broken English; no poverty as scenery. The birds are the egrets, the one
// kingfisher and the one duck family the spec names — nothing else. "Gran" is the spec's
// own working name for the flower boat's seller, kept here as a position only pending the
// owner's read (spec decision D6); this file names no words at all. Slice 2 has NO STORY:
// the three steps (spec section 7) are slice 3; this file invents no story or words.
//
// Placement note (recorded in results/T49.md): the spec sits the four sellers in their
// boats, the teacher cat on the boarding platform and the ducks and kingfisher over the
// water, but every point in a LIFE file must be off every collider, out of the water and
// on walkable ground, and the boarding platform is not a path; each such spot is therefore
// the bank, post or walk facing what the spec puts over the water, never a point on the
// water itself. The platform, the boat decks and the water carry no { x, z }.
import {
  CANAL, NEAR_WALK, FAR_WALK, BRIDGE, STEPS, SIDE_BOATS, FLOWER_BOAT, stiltHouses,
} from './floatingmarketplan.js';

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100; // the plan's own two-decimal rounding, as a local helper

// ---- The four sellers: fruit, noodles, flowers and Gran, each facing her boat from the bank (spec section 6: they sit in their boats; the boat itself holds no point — see the placement note above) ----
/** The fruit seller's spot: a step inside the near walkway's water-side edge, facing the fruit boat. { x, z } metres. */
export const FRUIT_SELLER = freeze({ x: SIDE_BOATS[0].x, z: NEAR_WALK.z - 0.5 });
/** The noodle seller's spot: a step inside the near walkway's water-side edge, facing the noodle boat. { x, z } metres. */
export const NOODLE_SELLER = freeze({ x: SIDE_BOATS[1].x, z: NEAR_WALK.z - 0.5 });
/** The flowers seller's spot: on the back walk, facing the flowers boat off the far bank. { x, z } metres. */
export const FLOWER_SELLER = freeze({ x: SIDE_BOATS[2].x, z: FAR_WALK.z });
/** Gran's spot: on the back walk facing the flower boat at the far end (the spec's working name, position only, D6). { x, z } metres. */
export const GRAN = freeze({ x: FLOWER_BOAT.x, z: FAR_WALK.z });
// ---- The three authored cats: one asleep on the bridge post, one on the far walk, one on the boarding steps; tap to meow is slice 2 code; none follows onto the water ----
/** The steps cat (the teacher): her resting spot on the near walkway's water-side edge, facing the boarding platform; the platform is not a path so it holds no point (see the placement note above). Her one hop ahead of a new player the first time is slice 2 code. { x, z } metres. */
export const STEPS_CAT = freeze({ x: STEPS.x, z: NEAR_WALK.z - 1 });
/** The bridge cat: her sleeping spot on the bridge's west side rail post at mid-span. { x, z } metres. */
export const BRIDGE_CAT = freeze({ x: BRIDGE.x - BRIDGE.w / 2, z: 0 });
/** The far walk cat: her spot on the back walk plus a short stroll route along it. { spot: { x, z }, route: [{ x, z }] } metres. */
export const FARWALK_CAT = freeze({
  spot: freeze({ x: 15, z: FAR_WALK.z }), // mid back walk, east of the bridge
  route: freeze([ // her unhurried stroll: along the back walk either side of her spot
    freeze({ x: 11, z: FAR_WALK.z }),
    freeze({ x: 19, z: FAR_WALK.z }),
  ]),
});
// ---- The birds: two egrets on the bank posts, one kingfisher facing the mid-canal, one duck family facing the scenery boats; no gulls ----
/** The two egrets' perches: on two near-bank rail posts, clear of the bridge meeting. { x, z } metres. */
export const EGRETS = freeze([
  freeze({ x: -15, z: CANAL.maxZ }), // west of the boarding steps, on a rail post
  freeze({ x: 3, z: CANAL.maxZ }), // east of the bridge's meeting with the near bank, on a rail post
]);
/** The kingfisher's spot: on the near walkway's water-side edge at the canal's mid-length, facing the crossing the spec has it make now and then (the crossing itself is over water — slice 2 code, not data). { x, z } metres. */
export const KINGFISHER = freeze({ x: 0, z: NEAR_WALK.z - 0.5 });
/** The duck family's spot: on the back walk at the canal's mid-length, facing the scenery boats between which they paddle (never in the way). { x, z } metres. */
export const DUCK_FAMILY = freeze({ x: -4, z: FAR_WALK.z });
// ---- The one ambient sound the spec's life section names: the wind chime on one stilt house (the plan's scatter places its first house; the chime is heard from the back walk before it) ----
/** The ambient sound spots: the wind chime on one stilt house, from the back walk before it. { x, z } metres. */
const [chimeHouse] = stiltHouses();
export const SOUND_SPOTS = freeze([
  freeze({ x: round2(chimeHouse.x), z: FAR_WALK.z }), // the wind chime, heard from the back walk in front of the first stilt house
]);
// ---- Counts the spec's life section names: 4 sellers, 3 cats, 2 egrets, 1 kingfisher ("now and then"), 1 duck family ----
export const LIFE_COUNTS = freeze({ sellers: 4, cats: 3, egrets: 2, kingfishers: 1, duckFamilies: 1 });
