// =============================================================================
// THE NIGHT MUSEUM (a small city museum after closing time, slice 1: the place). THE PLAN:
// every coordinate of the walkable building: the shell, the foyer, the glass atrium, the
// dinosaur hall and the tea room (slice 1's four spaces), the gallery, the clock room and the
// hall of birds (later slices), the paths between them, the seeded props, and the landmarks
// the spec lists as positions only: pure data and pure functions (no THREE, no clock, no
// Math.random; the scatters use seeded streams). museum.js and museumplan.js draw from these;
// the never-stuck flood reads them. North is -z, east is +x, metres. 64 x 52 m. Where things
// are (a ring of halls round the atrium):
//        [clock room]              THE LONG NECK (dinosaur hall)
//   [bird hall] -- [FOYER] -- [ATRIUM] -- [GALLERY]
//        [tea room]                 (the egg's home is the nest plinth)
// Numbers marked "start" are tuned from pictures. Life, story and jobs come in later slices.
// Names: our own. No name, mark or gag of any real museum, show or building is used here.
// =============================================================================

import { mulberry32 } from '../rng.js';

export const NIGHTMUSEUM_NAME = 'The Night Museum';
export const NIGHTMUSEUM_BOUNDS = Object.freeze({ minX: -32, maxX: 32, minZ: -26, maxZ: 26 });
export const NIGHTMUSEUM_SPAWN = Object.freeze({ x: 0, z: 22 }); // in the foyer, by the front door, the atrium's moon in view

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the spaces: a ring of halls round the atrium (the spec's section 3) ------------------------------------------------------
const space = (/** @type {string} */ id, /** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ id, minX, maxX, minZ, maxZ });
export const SPACES = freeze([
  space('foyer', -10, 10, 14, 26), // the foyer: the guard's desk, a coat stand, a warm lamp, a rug; the front door (shut, never opened)
  space('atrium', -11, 11, -6, 14), // the glass atrium (the hub): a glass dome, a round moon patch, four brass lamps, a dry fountain basin with a bench
  space('dino', -32, -11, -14, 14), // the dinosaur hall: the long-neck (18 m, on a low plinth ring), three tall windows, an empty nest plinth, a picture label
  space('gallery', 11, 32, -14, 14), // the gallery (four rooms, one coloured room each, one frame per room, a bench each)
  space('clock', -9, 9, -24, -6), // the clock room: the great gear clock on the north wall, two pendulum clocks, a brass compass tile
  space('birds', -32, -11, 14, 26), // the hall of birds: eight lit cases of painted wooden birds, step stools, a bench
  space('tea', 11, 32, 14, 26), // the tea room: the kettle and a hob, two armchairs, a radiator, a window, the saucer's mat
]);

// ---- the shell: the outer wall and the interior walls, with 3 m doorways (the spec's section 3) ---------------------------------
// Every doorway is 3 m wide (the cat is 0.6 m); the walls are solid colliders with a gap at every doorway.
export const DOOR_W = 3;
/** A wall run: [x1, z1, x2, z2] in metres, with the doorway gaps as [centre, width] pairs along it. */
const wall = (/** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ x2, /** @type {number} */ z2, /** @type {[number, number][]} */ doors) => freeze({ x1, z1, x2, z2, doors: freeze(doors.map((d) => freeze(d))) });
export const WALLS = freeze([
  // the outer shell (the front door is shut, never opened: no gap)
  wall(-32, 26, 32, 26, []), // south
  wall(-32, -26, 32, -26, []), // north
  wall(-32, -26, -32, 26, []), // west
  wall(32, -26, 32, 26, []), // east
  // the interior walls, each with its 3 m doorways
  wall(-10, 14, 10, 14, [[0, DOOR_W]]), // foyer north wall: the door to the atrium
  wall(-10, 14, -10, 26, [[20, DOOR_W]]), // foyer west wall: the door to the bird hall
  wall(10, 14, 10, 26, [[20, DOOR_W]]), // foyer east wall: the door to the tea room
  wall(-11, -6, 11, -6, [[0, DOOR_W]]), // atrium north wall: the door to the clock room
  wall(-11, -6, -11, 14, [[4, DOOR_W]]), // atrium west wall: the door to the dinosaur hall
  wall(11, -6, 11, 14, [[4, DOOR_W]]), // atrium east wall: the door to the gallery
  wall(-32, 14, -11, 14, [[-21, DOOR_W]]), // bird hall north wall: the door to the dinosaur hall
  wall(11, 14, 32, 14, [[21, DOOR_W]]), // gallery south wall: the door to the tea room
]);

// ---- the paths: [x1, z1, x2, z2] segments by width (metres): the ring, hall by hall ------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[0, 22, 0, 4]]), // the foyer's middle to the atrium's door
  group(3, [[0, 4, -21, 4], [-21, 4, -21, -6], [-21, -6, 0, -6], [0, -6, 0, -15]]), // the ring: atrium, dinosaur hall, clock room
  group(3, [[0, 4, 21, 4], [21, 4, 21, 20], [21, 20, 0, 20]]), // the ring: atrium, gallery, tea room, back to the foyer
  group(3, [[-21, 20, 0, 20], [0, 20, 0, 22]]), // the ring: bird hall, foyer
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the landmarks: positions only --------------------------------------------------------------------------------------------
export const MOON_PATCH = freeze({ x: 0, z: 4, r: 2.2 }); // the round moon patch on the atrium floor (the nap spot)
export const FOUNTAIN = freeze({ x: 6, z: 8, r: 1.1 }); // a dry fountain basin with a bench
export const LAMP_POSTS = freeze([[0, 14], [0, -6], [-11, 4], [11, 4]].map(([x, z]) => freeze({ x, z }))); // four brass lamps at the four doorways, that light as each hall is put right
export const DESK = freeze({ x: -6, z: 22, w: 2.4, d: 1.0 }); // the guard's desk and chair
export const COAT_STAND = freeze({ x: 6, z: 24 });
export const LONG_NECK = freeze({ x: -21, z: 0, len: 18, plinth: 1.2 }); // the long-necked dinosaur on a low plinth ring; the cat can walk between its legs
export const NEST_PLINTH = freeze({ x: -27, z: -8, r: 1.0 }); // the empty nest plinth with a painted outline (the egg's home)
export const EGG_START = freeze({ x: -12, z: -2 }); // the speckled egg on the floor (slice 2's odd-one-out; 15 m clear of the spawn)
export const EGG_HOME = freeze({ x: -27, z: -8 }); // the egg's home: the nest plinth
/** The egg's guide line: the polyline it slides along when nudged (slice 2; the spec's section 4). */
export const EGG_GUIDE = freeze([[ -12, -2 ], [ -16, -4 ], [ -21, -6 ], [ -27, -8 ]].map((p) => freeze(p)));

// ---- the seeded props: the benches, the cases, the stools, the chairs, the radiators (drawn, some solid) -------------------------
/** Where a prop may stand: inside the bounds, off the paths, clear of the doorways and the landmarks. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = NIGHTMUSEUM_BOUNDS;
  if (x < B.minX + 1 + r || x > B.maxX - 1 - r || z < B.minZ + 1 + r || z > B.maxZ - 1 - r) return false;
  if (pathGap(x, z) < 1.2 + r) return false;
  for (const l of [MOON_PATCH, FOUNTAIN, DESK, COAT_STAND, LONG_NECK, NEST_PLINTH]) {
    const lr = 'r' in l ? l.r : 'len' in l ? l.len / 2 : 'w' in l ? Math.hypot(l.w, l.d) / 2 : 0.6;
    if (Math.hypot(x - l.x, z - l.z) < lr + 1.2 + r) return false;
  }
  return true;
}
/** The benches and step stools, as { x, z, yaw } (seeded; drawn, the benches are solid). */
export function benches() {
  const rnd = mulberry32(0xb3c22);
  const spots = [[-6, 8], [6, -2], [-24, 10], [24, 8], [-27, 20], [27, 20], [0, -12]];
  /** @type {{ x: number, z: number, yaw: number }[]} */
  const out = [];
  for (const [x, z] of spots) {
    if (!room(x, z, 0.5)) continue;
    out.push(freeze({ x: round2(x + (rnd() - 0.5) * 0.6), z: round2(z + (rnd() - 0.5) * 0.5), yaw: round2(rnd() * Math.PI * 2) }));
  }
  return out;
}
/** The lamp pools' warm spots (drawn, never solid): one per doorway and one per hall. */
export function lampPools() {
  const rnd = mulberry32(0x70a1);
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (const l of LAMP_POSTS) out.push(freeze({ x: l.x, z: l.z, r: round2(1.4 + rnd() * 0.4) }));
  for (const s of SPACES) { const cx = (s.minX + s.maxX) / 2, cz = (s.minZ + s.maxZ) / 2; if (s.id !== 'atrium') out.push(freeze({ x: round2(cx), z: round2(cz), r: round2(2 + rnd() * 0.6) })); }
  return out;
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------
/** The walls (as segments, not circles), the long-neck's plinth, the nest plinth, the desk, the coat stand, the fountain and the benches, as { x, z, r } circles or wall runs (the walk's colliders). */
export function nightmuseumColliders() {
  return [
    { x: LONG_NECK.x, z: LONG_NECK.z, r: round2(LONG_NECK.plinth) },
    { x: NEST_PLINTH.x, z: NEST_PLINTH.z, r: NEST_PLINTH.r },
    { x: DESK.x, z: DESK.z, r: round2(Math.hypot(DESK.w, DESK.d) / 2) },
    { x: COAT_STAND.x, z: COAT_STAND.z, r: 0.4 },
    { x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r },
    ...benches().map((b) => ({ x: b.x, z: b.z, r: 0.45 })),
  ];
}

// ---- the look (start: warm cream and honey wood, lilac-blue moon; no black anywhere) ------------------------------------------------
export const LOOK = freeze({
  floor: 0xe5c79a, wall: 0xf3e9d8, ceiling: 0xf6efe2, // honey wood, cream, warm cream
  moon: 0xb9c6ec, moonLight: 0xe8e2f6, // a bright, lilac-blue sky, not a void
  lamp: 0xffd9a0, // warm lamp pools
  accent: 0xc9a24b, // brass
});
export const NIGHTMUSEUM_POIS = freeze([
  [0, 22], // the foyer, by the front door
  [0, 4], // the atrium's moon patch
  [-21, 0], // the dinosaur hall, at the long-neck's legs
  [21, 4], // the gallery's hub
  [-21, 20], // the hall of birds
  [21, 20], // the tea room
  [0, -15], // the clock room
].map(([x, z]) => freeze({ x, z })));
