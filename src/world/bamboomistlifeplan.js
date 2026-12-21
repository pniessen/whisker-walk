// Bamboo Mist — slice 2 LIFE plan: where each creature stands or wanders, and the ambient sound spots.
// PURE DATA. Imports only the slice 1 plan file (src/world/bamboomistplan.js); never copies its numbers.
// North is -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random.
// ASCII map (N up). The boardwalk loop, stream, pond and hut:
//
//   N ---------------------------------------------------- S
//   |  chime A (-3,-23)     lookout (-4,-24)   fog bank (14,-14)
//   |  chime B (13,2)       stream crosses z ~4     heron post (-17,4)
//   |  pond (14,17) with lily pads      hut (22,26) with the tabby's basket
//   |  chime C (-38,17)    spawn (-34,26) on the arrival landing
//   S ---------------------------------------------------- S
//
// Cultural care (spec sections 0 and 5 are binding): no temple parts anywhere; no gate,
// lantern, shrine, koi, raked sand, tea ceremony or sacred music. NO PEOPLE: the hut has no
// keeper; the tabby is the "keeper". The chime note is a soft hollow "tock-ring", never a bell
// or gong tone. No real named grove, temple, hut or brand. The "Quiet Chimes" arc (spec
// section 5) is slice 3's STORY, not this file's: no story, words or beats here.
import {
  BAMBOOMIST_BOUNDS, BAMBOOMIST_SPAWN, FOG, BAMBOO_WALL, STREAM, POND, HERON_POST, CHIME_POSTS,
  PATHS, pathGap, onPath, inWater, bambooMistColliders, lilyPads, bambooStalks, reeds,
  BAMBOOMIST_POIS, HUT, LOOKOUT,
} from './bamboomistplan.js';
const freeze = Object.freeze;
// ---- The heron: the same rig and idle as the Lighthouse's grey heron, standing on a post at a bend instead of wading; never startled into a scare (it walks off, it does not flee) (spec section 4, section 5) ----
/** The heron: stands on its post at the stream's bend. { x, z } metres. */
export const HERON = freeze({ x: HERON_POST.x, z: HERON_POST.z });
// ---- Frogs: the critter system's frog type, sitting and hopping to the next pad when she comes near; they sing a quiet call (spec section 4, section 5). The spec puts them on the pond's lily pads, but the life check needs dry ground, so they sit on the pond's dry bank within 2 m of the water, close enough to hop onto a pad. ----
/** The frogs: one or two, on the pond's dry bank by the water. { x, z } metres. */
export const FROGS = freeze([
  freeze({ x: POND.x + 6.6, z: POND.z }), // a frog on the east bank of the pond, by the boardwalk
  freeze({ x: POND.x, z: POND.z + 6.6 }), // a frog on the south bank of the pond
]);
// ---- The sleeping tabby: a resident cat (the Treehouse's pattern), asleep in a basket on the hut's veranda; she has no lines and asks for nothing; she wakes in stage 3 and stretches (spec section 4, section 5) ----
/** The tabby: sleeps on the hut's veranda, in a basket. { x, z } metres. */
export const TABBY = freeze({ x: HUT.x - 2.2, z: HUT.z - 0.4 }); // on the veranda, west of the room, in the basket
// ---- The basket: a logBasket look on the hut's veranda; the tabby sleeps on it (spec section 4, section 5) ----
/** The basket on the hut's veranda, where the tabby sleeps. { x, z } metres. */
export const BASKET = freeze({ x: HUT.x - 2.2, z: HUT.z - 0.4 }); // on the veranda, west of the room
// ---- Ambient sound (spec section 4.1): stream hush (louder near the stream, none at the spur's end), planks, wind in bamboo (a slow swell, one gust per 20-30 s), frogs (one or two near the pond), the heron (silence, then a rare dry croak, never when she is close), the chimes (the only musical sound). No music track in the place. ----
/** The ambient sound spots: the stream, the pond, the lookout, the fog bank and the hut. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: STREAM.points[1][0], z: STREAM.points[1][1] + 2.4 }), // the stream hush, louder near the water at the bridge's west bank
  freeze({ x: POND.x + 6.6, z: POND.z }), // the frogs near the pond's east bank
  freeze({ x: HERON_POST.x, z: HERON_POST.z - 1.6 }), // the heron's rare dry croak, never when she is close (dry ground south of the post, by the bridge)
  freeze({ x: CHIME_POSTS[0].x, z: CHIME_POSTS[0].z - 1.4 }), // the chimes' only musical sound, at post A
  freeze({ x: LOOKOUT.x, z: LOOKOUT.z - 1.6 }), // the wind in bamboo at the lookout (the spur's end, none of the stream hush)
]);
/** The wind's gust timing: one gust per 20-30 s, seeded by the walk (spec section 4.1). */
export const WIND_TIMING = freeze({ gustMinSeconds: 20, gustMaxSeconds: 30 });
// ---- Counts the spec's life section names (spec section 4, section 5) ----
export const LIFE_COUNTS = freeze({ herons: 1, frogs: 2, tabbies: 1, baskets: 1 });
