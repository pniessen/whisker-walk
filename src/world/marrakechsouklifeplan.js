// The Lantern Souk (Marrakech Souk) — slice 2 LIFE plan: where each creature stands or wanders, the
// three grown-ups at work, the trays and targets, and the ambient sound spots. PURE DATA. Imports
// only the slice 1 plan file (src/world/marrakechsoukplan.js); never copies its numbers. North is
// -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random. ASCII map (N up; the gate is
// the south end):
//
//   N: the far roofs (positions only, no landmark)
//   THE COURTYARD (z -10..-28): the fountain at its middle; the courtyard tray by its west walk;
//        the sun spot in the shade the tray can light
//   THE ROOF (west of the lane, 4.2 m up): the drying line of dyed wool; the roof cats' cushions
//   THE LANE (x 0): the spice seller, the wool dyer and the lamp maker at their recesses;
//        the lane tray; Cumin's warm stripe near the gate
//   THE GATE (spawn, z 24): the arch; the first stripe is where Cumin sleeps
//   S: the gate's arch posts
//
// Cultural care (spec section 11 is binding): no snake charmers, no performing monkeys, no camels
// or donkeys (the cast is cats, and the sound list has no caged birds); no genies, magic carpets,
// treasure, thieves, daggers or chase; no haggling, pushy sellers, beggars or pickpockets — the
// three grown-ups are at their craft and are glad to see a cat (they never chase, shoo or sell);
// plain everyday clothes, hat null, no fez, veil or robe (no new garment); NO religious building,
// no call to prayer, no prayer as play; no Arabic or Amazigh script, no pretend writing, no
// accented English (signs are pictures; this file names no words at all); no real landmarks or
// copied tile masterworks; the sounds are water, footsteps, a hammer on brass and doves — no film
// "East" music; spice, wool, pottery, brass and oranges only — no meat stalls, tanning pits or
// caged birds. The grown-ups have no names (kind is set by hand in slice 2 code). Slice 2 has NO
// STORY: the four stages and the job words (spec section 7) are slice 3; this file invents no
// story or words.
import {
  MARRAKECHSOUK_BOUNDS, MARRAKECHSOUK_SPAWN, GATE, SHOPS, FOUNTAIN, PLANK, CLIMB,
  pathGap, onPath, inWater,
} from './marrakechsoukplan.js';

const freeze = Object.freeze;

// ---- Cumin, the lead: the lamp maker's cat, sandy ginger, unhurried, always asleep in the warmest stripe; she wakes and strolls along the bright bands (spec section 7's lead) ----
/** Cumin: her sleeping spot in the warm stripe by the gate plus a short stroll route up the lane. { x, z } metres. */
export const CUMIN = freeze({
  spot: freeze({ x: 1.2, z: 21 }), // the warm stripe inside the gate, a few steps along the lane from the spawn
  route: freeze([ // her unhurried stroll: up the lane's bright bands toward the courtyard
    freeze({ x: -0.8, z: 16 }),
    freeze({ x: 1, z: 10 }),
  ]),
});
// ---- The three grown-ups at work: a spice seller, a wool dyer and a lamp maker, each at their own shop recess, friendly, never chasing, shooing or selling (spec section 6); hat null is slice 2 code, not data ----
/** The spice seller's spot at her recess, a step off the lane. { x, z } metres. */
export const SPICE_SELLER = freeze({ x: -1.2, z: 14 });
/** The wool dyer's spot at his recess, a step off the lane. { x, z } metres. */
export const WOOL_DYER = freeze({ x: 1.2, z: 8 });
/** The lamp maker's spot at his recess, a step off the lane. { x, z } metres. */
export const LAMP_MAKER = freeze({ x: 1.2, z: -6 });
// ---- The roof cats: two or three resting cats on the roof terrace, in the sun patches and by the drying line (spec section 2's roof row) ----
/** The roof cats' cushion spots: one on the roof walk by the awning top, one off the terrace's east edge, one far along the drying line. { x, z } metres. */
export const ROOF_CATS = freeze([
  freeze({ x: -10, z: -12.5 }), // on the roof walk, a step off the path, the parapet in view
  freeze({ x: -12, z: -13.4 }), // by the awning top, in the sun patch the terrace gets
  freeze({ x: -12.5, z: -20 }), // far along the terrace, under the washing lines, off the roof's own walk
]);
// ---- The drying line's foot: where the dyed wool hangs to dry (the line itself is slice 1's woolLines scatter); job J1's drop point, a plain fetch ----
/** The drying line's foot: the terrace ground where a carried skein is hung, between the awning and the jars. { x, z } metres. */
export const DRYING_LINE = freeze({ x: -12.5, z: -20 });
// ---- The trays: one in the courtyard, one on the roof, one in the lane; each tips to its settings and lights a fixed target (spec section 5) ----
/** The courtyard tray's stand: the courtyard's west walk, a step off the ring, clear of the fountain. { x, z } metres. */
export const TRAY_COURTYARD = freeze({ x: -4, z: -13 });
/** The roof tray's stand: the roof walk, a step off it, by the jar rack. { x, z } metres. */
export const TRAY_ROOF = freeze({ x: -11.5, z: -15 });
/** The lane tray's stand: the lane's north end near the courtyard mouth, a step off the lane's edge. { x, z } metres. */
export const TRAY_LANE = freeze({ x: 1.5, z: -8.5 });
// ---- The targets the trays can light: the sun spot in the courtyard's shade, the lamp hook by the lamp shop, the blue skein's corner in the arcade (spec sections 5, 7 stage 2) ----
/** The sun spot: the shaded floor in the courtyard the courtyard tray's light can reach. { x, z } metres. */
export const SUN_SPOT = freeze({ x: -10.5, z: -20 });
/** The lamp hook: by the lamp maker's recess where job J3's lamp goes (plain fetch; no words). { x, z } metres. */
export const LAMP_HOOK = freeze({ x: 3.4, z: -9 });
// ---- Ambient sound: the fountain's water, a hammer on brass, footsteps in the lane, the doves over the courtyard (spec section 11's sound list; no music, no call to prayer, no caged birds) ----
/** The ambient sound spots: the fountain's water, the brass hammer, the lane's footsteps and the doves over the courtyard. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: 0, z: -12 }), // the fountain's water, from the courtyard's south walk
  freeze({ x: 2, z: -4.5 }), // the hammer on brass, from the lamp maker's recess
  freeze({ x: 0, z: 17 }), // the footsteps in the lane, mid-lane
  freeze({ x: 6, z: -26 }), // the doves over the courtyard's south-east corner
]);
// ---- Counts the spec's slice 2 names: Cumin (1), three grown-ups (spec section 6), two or three roof cats (spec section 2's roof row; 3 is my pick, see results/T48.md) ----
export const LIFE_COUNTS = freeze({ cumin: 1, grownUps: 3, roofCats: 3 });
