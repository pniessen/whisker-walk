// Chimney Valley — slice 2 LIFE plan: where each creature and person stands or wanders, and the ambient sound spots.
// PURE DATA. Imports only the slice 1 plan file (src/world/cappadociavalleyplan.js); never copies its numbers.
// North is -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random.
// ASCII map (N up). The valley, the lane and the field:
//
//   N ------------------------------------------------------------------ S
//   |  chimney grove x -30..10, z -38..-4 (12 cones)      LAUNCH FIELD (18,-24): oval 26 x 14, hut (26,-20), six basket rings
//   |  PIGEON WALL x -44, z -15..15 (30 m long, ~40 holes; doves on its face and on stakes)
//   |  BAKERY (-26,16) with bench (-23.5,13.5)      POTTERY YARD (-8,20) 10 x 6: kiln (-11.8,20), wheel, shelves
//   |  THE WELL (4,2) at the lane bend                    ~ the winding lane (the spine) ~
//   |  orchard strips x -42..-20, z -36..-2            SPAWN (-40,34) south-west corner
//   S ------------------------------------------------------------------ S
//
// Cultural care (spec section 8 is binding): no real region, country, place or person is named;
// the people are villagers in everyday work clothes, no national dress, no flags, no religious
// symbols, no places of worship, no inscriptions. The dove wall is "the pigeon wall" or "the
// dove wall"; a cave house is "a round house"; no "cliff", no "underground", no "tomb", no
// "cave of". Slice 2 has NO STORY: the tie loop, the bun and the ride (spec sections 4 and 7) are
// slice 3, and this file invents no story or words. The keeper, the baker and the potter are
// unnamed here; their names are a slice-3 name-check job (spec section 8).
import {
  CAPPADOCIAVALLEY_BOUNDS, CAPPADOCIAVALLEY_SPAWN, PIGEON_WALL, BAKERY, POTTERY, WELL,
  LAUNCH_FIELD, PATHS, pathGap, onPath, inWater, cappadociaValleyColliders,
} from './cappadociavalleyplan.js';

const freeze = Object.freeze;

// ---- The keeper (a person from the people kit): at the keeper's hut on the launch field; waves, points, cheers (spec section 5) ----
/** The balloon keeper: a spot at the hut plus a short route down toward the field's south foot. { x, z } metres. */
export const KEEPER = freeze({
  spot: freeze({ x: LAUNCH_FIELD.hut.x, z: LAUNCH_FIELD.hut.z - 2 }), // at the keeper's hut, on the field
  route: freeze([ // a short route from the hut toward the field's south foot, where the fleet's loose basket waits (slice 3's job, not this file's)
    freeze({ x: LAUNCH_FIELD.hut.x - 2, z: LAUNCH_FIELD.hut.z - 4 }),
    freeze({ x: LAUNCH_FIELD.x + 4, z: LAUNCH_FIELD.z - 5 }),
  ]),
});
// ---- The baker: stands at the bakery bench; every so often holds up a warm loaf (spec section 5) ----
/** The baker: a spot at the bakery's bench plus a short route toward the lane. { x, z } metres. */
export const BAKER = freeze({
  spot: freeze({ x: BAKERY.bench.x, z: BAKERY.bench.z - 1 }), // at the bakery bench, in front of the round house
  route: freeze([ // a short route from the bench toward the lane beside the bakery
    freeze({ x: BAKERY.bench.x - 1, z: BAKERY.bench.z - 2 }),
    freeze({ x: BAKERY.x + 3, z: BAKERY.z - 4 }),
  ]),
});
// ---- The potter: turns a wheel in the yard; a gentle pat on a pot; a pause to nod (spec section 5) ----
/** The potter: a spot at the pottery yard's wheel plus a short route along the yard toward the shelves. { x, z } metres. */
export const POTTER = freeze({
  spot: freeze({ x: POTTERY.x + 2, z: POTTERY.z - 1 }), // at the wheel, in the yard east of the kiln
  route: freeze([ // a short route along the yard from the wheel toward the drying shelves
    freeze({ x: POTTERY.x + 3, z: POTTERY.z }),
    freeze({ x: POTTERY.x + 1, z: POTTERY.z + 1.5 }),
  ]),
});
// ---- Strays: the game's existing stray cats wander the lane and the field's edge, a seeded stream like in other places; one dozes by the kiln (spec section 5). No new rig. ----
/** The strays: wander spots and short routes on the lane and at the field's edge. { x, z } metres, each point on the lane's spine or the field's rim. */
export const STRAYS = freeze([
  freeze({ spot: freeze({ x: -41, z: 8 }), route: freeze([freeze({ x: -42, z: 12 }), freeze({ x: -40, z: 4 })]) }), // a stray on the lane by the pigeon wall, wandering up and down the spine
  freeze({ spot: freeze({ x: -24, z: -16 }), route: freeze([freeze({ x: -28, z: -14 }), freeze({ x: -20, z: -15 })]) }), // a stray on the lane's north bend, near the grove
  freeze({ spot: freeze({ x: 3, z: 8 }), route: freeze([freeze({ x: -2, z: 12 }), freeze({ x: 6, z: 4 })]) }), // a stray on the lane between the well and the yard
  freeze({ spot: freeze({ x: 5, z: -24 }), route: freeze([freeze({ x: 8, z: -28 }), freeze({ x: 6, z: -20 })]) }), // a stray at the field's west edge, on the field's rim
  freeze({ spot: freeze({ x: 18, z: -16 }), route: freeze([freeze({ x: 14, z: -15 }), freeze({ x: 22, z: -16 })]) }), // a stray at the field's south edge, by the lane's last leg
]);
/** The dozing stray: a spot by the kiln's south side, within 2 m of the kiln's edge, on dry open ground. { x, z } metres. */
export const DOZING_STRAY = freeze({ x: POTTERY.x - POTTERY.w / 2 + 2.4, z: POTTERY.z + 1.6 }); // dozes by the kiln, just south-east of it
// ---- Doves: 20 small white-and-grey birds on the dove wall and on stakes; a few flutter up when she passes and settle again; they never rise out of sight (spec section 5). The spots are ground points under the perches; the pooled far-flock draw is render's business, not this file's. ----
/** The doves: 20 spots, most on the pigeon wall's face and a few at the field's stakes, each with a tiny flutter route on the ground. { x, z } metres. */
export const DOVES = freeze([
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 0.6, z: -13 }), route: freeze([freeze({ x: PIGEON_WALL.x + 1.2, z: -13 }), freeze({ x: PIGEON_WALL.x + 0.6, z: -12.4 })]) }), // a dove low on the pigeon wall's face, south end
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 0.6, z: -10 }), route: freeze([freeze({ x: PIGEON_WALL.x + 1.2, z: -10 }), freeze({ x: PIGEON_WALL.x + 0.6, z: -9.4 })]) }), // a dove on the wall's face, south of centre
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 0.6, z: -7 }), route: freeze([freeze({ x: PIGEON_WALL.x + 1.2, z: -7 }), freeze({ x: PIGEON_WALL.x + 0.6, z: -6.4 })]) }), // a dove on the wall's face, south of centre
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 0.6, z: -4 }), route: freeze([freeze({ x: PIGEON_WALL.x + 1.2, z: -4 }), freeze({ x: PIGEON_WALL.x + 0.6, z: -3.4 })]) }), // a dove on the wall's face, mid-south
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 0.6, z: -1 }), route: freeze([freeze({ x: PIGEON_WALL.x + 1.2, z: -1 }), freeze({ x: PIGEON_WALL.x + 0.6, z: -0.4 })]) }), // a dove on the wall's face, at the middle
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 0.6, z: 2 }), route: freeze([freeze({ x: PIGEON_WALL.x + 1.2, z: 2 }), freeze({ x: PIGEON_WALL.x + 0.6, z: 2.6 })]) }), // a dove on the wall's face, mid-north
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 0.6, z: 5 }), route: freeze([freeze({ x: PIGEON_WALL.x + 1.2, z: 5 }), freeze({ x: PIGEON_WALL.x + 0.6, z: 5.6 })]) }), // a dove on the wall's face, mid-north
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 0.6, z: 8 }), route: freeze([freeze({ x: PIGEON_WALL.x + 1.2, z: 8 }), freeze({ x: PIGEON_WALL.x + 0.6, z: 8.6 })]) }), // a dove on the wall's face, north of centre
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 0.6, z: 11 }), route: freeze([freeze({ x: PIGEON_WALL.x + 1.2, z: 11 }), freeze({ x: PIGEON_WALL.x + 0.6, z: 11.6 })]) }), // a dove on the wall's face, north end
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 1.4, z: -11.5 }), route: freeze([freeze({ x: PIGEON_WALL.x + 2, z: -11.5 }), freeze({ x: PIGEON_WALL.x + 1.4, z: -10.9 })]) }), // a dove one step off the wall's face, between two holes
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 1.4, z: -2.5 }), route: freeze([freeze({ x: PIGEON_WALL.x + 2, z: -2.5 }), freeze({ x: PIGEON_WALL.x + 1.4, z: -1.9 })]) }), // a dove one step off the wall's face, mid-south
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 1.4, z: 6.5 }), route: freeze([freeze({ x: PIGEON_WALL.x + 2, z: 6.5 }), freeze({ x: PIGEON_WALL.x + 1.4, z: 7.1 })]) }), // a dove one step off the wall's face, mid-north
  freeze({ spot: freeze({ x: PIGEON_WALL.x + 1.4, z: 13 }), route: freeze([freeze({ x: PIGEON_WALL.x + 2, z: 13 }), freeze({ x: PIGEON_WALL.x + 1.4, z: 13.6 })]) }), // a dove one step off the wall's face, north end
  freeze({ spot: freeze({ x: LAUNCH_FIELD.x - 9, z: LAUNCH_FIELD.z + 8 }), route: freeze([freeze({ x: LAUNCH_FIELD.x - 8.4, z: LAUNCH_FIELD.z + 8 }), freeze({ x: LAUNCH_FIELD.x - 9, z: LAUNCH_FIELD.z + 8.6 })]) }), // a dove on a stake at the field's south-west corner
  freeze({ spot: freeze({ x: LAUNCH_FIELD.x + 9, z: LAUNCH_FIELD.z + 8 }), route: freeze([freeze({ x: LAUNCH_FIELD.x + 9.6, z: LAUNCH_FIELD.z + 8 }), freeze({ x: LAUNCH_FIELD.x + 9, z: LAUNCH_FIELD.z + 8.6 })]) }), // a dove on a stake at the field's south-east corner
  freeze({ spot: freeze({ x: LAUNCH_FIELD.x - 10, z: LAUNCH_FIELD.z - 8 }), route: freeze([freeze({ x: LAUNCH_FIELD.x - 9.4, z: LAUNCH_FIELD.z - 8 }), freeze({ x: LAUNCH_FIELD.x - 10, z: LAUNCH_FIELD.z - 7.4 })]) }), // a dove on a stake at the field's north-west corner
  freeze({ spot: freeze({ x: LAUNCH_FIELD.x + 10, z: LAUNCH_FIELD.z - 8 }), route: freeze([freeze({ x: LAUNCH_FIELD.x + 10.6, z: LAUNCH_FIELD.z - 8 }), freeze({ x: LAUNCH_FIELD.x + 10, z: LAUNCH_FIELD.z - 7.4 })]) }), // a dove on a stake at the field's north-east corner
  freeze({ spot: freeze({ x: LAUNCH_FIELD.x, z: LAUNCH_FIELD.z + 9 }), route: freeze([freeze({ x: LAUNCH_FIELD.x + 0.6, z: LAUNCH_FIELD.z + 9 }), freeze({ x: LAUNCH_FIELD.x, z: LAUNCH_FIELD.z + 9.6 })]) }), // a dove on a stake at the field's south rim, mid
  freeze({ spot: freeze({ x: LAUNCH_FIELD.x - 5, z: LAUNCH_FIELD.z - 9.5 }), route: freeze([freeze({ x: LAUNCH_FIELD.x - 4.4, z: LAUNCH_FIELD.z - 9.5 }), freeze({ x: LAUNCH_FIELD.x - 5, z: LAUNCH_FIELD.z - 8.9 })]) }), // a dove on a stake at the field's north rim, west of centre
  freeze({ spot: freeze({ x: LAUNCH_FIELD.x + 5, z: LAUNCH_FIELD.z - 9.5 }), route: freeze([freeze({ x: LAUNCH_FIELD.x + 5.6, z: LAUNCH_FIELD.z - 9.5 }), freeze({ x: LAUNCH_FIELD.x + 5, z: LAUNCH_FIELD.z - 8.9 })]) }), // a dove on a stake at the field's north rim, east of centre
]);
// ---- The fleet: 6 balloons — five rise at first light on a fixed seeded order and drift to a gentle hover along the ridge, one waits with loose lines (spec section 5). The hover is in the sky, so it has no ground {x, z}; only the counts and the rule are data. ----
/** The fleet's counts: six balloons, five rising at first light, one waiting. */
export const FLEET = freeze({ balloons: 6, risingAtFirstLight: 5, waiting: 1, hover: 'along the ridge, high, out of reach; never near the ground or the child' });
// ---- Ambient sound: the valley's quiet morning — the oven's soft crackle and the baker's bench, the kiln's low glow-hiss, the well's bucket rope, the doves' coos on the wall, the field's stillness with a soft burner whoosh at the fleet's rise (spec sections 5 and 11: the bakery plume and kiln glow are slice 2). ----
/** The ambient sound spots: the bakery bench, the kiln, the well, the pigeon wall and the launch field. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: BAKERY.bench.x, z: BAKERY.bench.z }), // the oven's soft crackle and the bakery's morning calm, at the bench
  freeze({ x: POTTERY.x - POTTERY.w / 2 + 1.2, z: POTTERY.z - 1.6 }), // the kiln's low glow-hiss, just south of the kiln
  freeze({ x: WELL.x + 1.6, z: WELL.z }), // the well's bucket rope, east of the well at the lane bend
  freeze({ x: PIGEON_WALL.x + 2, z: 0 }), // the doves' coos, on the open ground before the pigeon wall's face
  freeze({ x: LAUNCH_FIELD.x, z: LAUNCH_FIELD.z + 6 }), // the field's stillness and the soft whoosh at the fleet's rise, on the field's south half
]);
// ---- Counts the spec's life section names (spec section 5) ----
export const LIFE_COUNTS = freeze({ keepers: 1, bakers: 1, potters: 1, strays: 6, dozingStrays: 1, doves: 20, balloons: 6 });
