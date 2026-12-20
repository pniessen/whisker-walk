// =============================================================================
// BAMBOO MIST: THE PLAN (slice 1: the place). A low, wet, cool, green and quiet grove of tall bamboo in cool fixed fog
// (84 x 66 m, north = the bamboo wall): wooden boardwalks wind through it over wet ground and a slow stream, with low rope
// rails and small planked bridges. The stream enters at the west edge near z 5, bends east and leaves at the east edge near
// z 2 (3 m wide, 0.5 m deep, wadeable); a lily-pad pond (r 6 m) sits in the SE. The main boardwalk loop (about 250 m of
// 1.2 m planks, 0.35 m above the ground) runs from the spawn at the boardwalk's foot, north to the stream crossing,
// north-east to the fog bank, east, south to the pond and the tea hut, and back along the south; a spur runs north to the
// grove lookout and the hut boardwalk leads to the tea hut. Three empty chime posts stand along the walk. The tea hut is a
// plain stilt hut with an open veranda (no keeper; the tabby is the "keeper", a later slice). Pure data and pure functions
// (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x, metres. "Bamboo Mist" is
// a placeholder name; no real place, street, building, grove, temple or person is named. Cultural care: no temple parts
// (no gate, lantern, shrine, koi, raked sand, tea ceremony or sacred music), no people, plain English names; the chimes are
// plain bamboo and wooden tubes, never a bell, gong, prayer flag or shrine. The water is shallow and wadeable, never a
// barrier. The heron, the frogs, the sleeping tabby and the chimes are later slices.
//
//   N: THE BAMBOO WALL (dense, 12 m; the fog is the horizon, never a visible wall)
//   ================================================================= THE BAMBOO WALL =====
//        THE GROVE LOOKOUT (-4, -24), the spur's end            THE FOG BANK (+14, -14)
//              the lookout spur off the loop                 the thick fog, a pad of boards
//   THE HERON POST (-17, 4)      the boardwalk loop:         /            \
//        3 m upstream of the bridge  spawn -> N to the stream crossing -> NE to the fog bank -> E -> S to the pond and hut -> back S
//   ~ the stream (3 m, wadeable) ~ the bridge (-14, 3) ~  the POND (+14, +17), lily pads  the TEA HUT (+22, +26) on stilts
//   the chime posts A (-3, -23), B (+13, +2), C (-38, 17), empty, a 2.4 m post with a hook
//   SPAWN (-34, 26), SW, at the boardwalk's foot on the arrival landing, the grove in view, north
//   ~ cool fixed fog, no rain; the water is shallow and wadeable, never a barrier ~
// =============================================================================

import { mulberry32 } from '../rng.js';
import { createGround } from '../ground.js';

export const BAMBOOMIST_NAME = 'Bamboo Mist'; // a placeholder; the place is our own invention (the spec's respect section)
export const BAMBOOMIST_BOUNDS = Object.freeze({ minX: -42, maxX: 42, minZ: -33, maxZ: 33 });
export const BAMBOOMIST_SPAWN = Object.freeze({ x: -34, z: 26 }); // SW, at the boardwalk's foot on the arrival landing, the grove in view, north

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the fog look and the bamboo wall -------------------------------------------------------------------------------------------------------------------------------------------------
export const FOG = freeze({ near: 8, far: 38, colour: 0xbfc9c2 }); // a cool fixed fog: the sight lines are short and the wall dissolves before she can see it end; no rain, no schedule
export const BAMBOO_WALL = freeze({ h: 12, dense: true }); // a dense bamboo wall all round the edge; the fog is the horizon, never a visible wall; the stream enters and leaves under it

// ---- the water (shallow and wadeable, never a barrier) ------------------------------------------------------------------------------------------------------------------------------------
export const STREAM = freeze({ width: 3, depthM: 0.5, points: freeze([[-42, 5], [-14, 4], [14, 3], [42, 2]].map((p) => freeze(p))) }); // enters the west edge near z 5, bends east, leaves the east edge near z 2
export const POND = freeze({ x: 14, z: 17, r: 6 }); // a lily-pad pond in the SE; the frogs sit on its pads (a later slice)
export const HERON_POST = freeze({ x: -17, z: 2.6, h: 2 }); // the heron's post, in the stream just north of the bridge boards (at z 4 it stood on the boards) (a landmark; the heron is a later slice)
export const CHIME_POSTS = freeze([[-1.2, -23], [13, 0], [-38, 17]].map(([x, z]) => freeze({ x, z, h: 2.4 }))); // three empty posts with a hook, one near each of the three finds; the chimes are gone (a later slice)

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.6, [[-34, 28, -34, 22]]), // the arrival landing at the boardwalk's foot (wider, so the spawn is at least 1 m inside its edge)
  group(1.2, [ // the main boardwalk loop (closed), 1.2 m planks over wet ground
    [-34, 22, -30, 12], // north up the west side from the landing
    [-30, 12, -22, 6],
    [-22, 6, -14, 3], // to the stream crossing (the bridge)
    [-14, 3, -14, -7], // north from the crossing
    [-14, -7, -2, -14], // north-east
    [-2, -14, 14, -14], // east to the fog bank
    [14, -14, 26, -6], // east, turning south
    [26, -6, 24, 6], // south, clear of the pond (a metre east of its edge)
    [24, 6, 22, 16],
    [22, 16, 19, 23],
    [19, 23, 4, 26], // back along the south (the corner is 19, 23, not 20, 24: the hut's north-west stilt foot stood on the boards)
    [4, 26, -18, 28],
    [-18, 28, -34, 22], // back to the landing's foot
  ]),
  group(1.2, [[-14, -7, -4, -24]]), // the spur to the grove lookout (north off the loop), ending in a 3 x 3 m platform
  group(1.2, [[4, 26, 19, 26]]), // the hut boardwalk (south-east off the loop), to the tea hut's veranda
]);
export const LOOKOUT = freeze({ x: -4, z: -24, platform: freeze({ w: 3, d: 3 }) }); // the grove lookout: the spur's end, a 3 x 3 m platform, the quiet spot
export const HUT = freeze({ x: 22, z: 26, deck: freeze({ w: 5, d: 3.5, onStilts: true }), room: freeze({ w: 3, d: 2.5 }), veranda: 'west' }); // the plain stilt tea hut; the veranda faces the boardwalk; no keeper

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

/** Is (x, z) in the stream or the pond? The boardwalk is a dry deck, so a point on it is never "in water"; the water itself is shallow and wadeable (the stream is 0.5 m deep), so it is never a barrier and nothing can be stranded by it. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (onPath(x, z)) return false; // the boardwalk is the dry way
  if (Math.hypot(x - POND.x, z - POND.z) <= POND.r) return true;
  for (let i = 0; i < STREAM.points.length - 1; i++) {
    const [ax, az] = STREAM.points[i];
    const [bx, bz] = STREAM.points[i + 1];
    const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
    if (Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) <= STREAM.width / 2) return true;
  }
  return false;
}

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('crossing', -14, 3, 6, 'The Stream Crossing'),
  Z('lookout', LOOKOUT.x, LOOKOUT.z, 6, 'The Grove Lookout'),
  Z('fog', 14, -14, 6, 'The Fog Bank'),
  Z('hut', HUT.x, HUT.z, 7, 'The Tea Hut'),
  Z('pond', POND.x, POND.z, 6, 'The Pond'),
  Z('heron', HERON_POST.x, HERON_POST.z, 4, 'The Heron Post'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded bamboo, reeds and lily pads ----------------------------------------------------------------------------------------------------------------------------------------------
const CULMS = freeze([0x6f8f5a, 0x7da065, 0x5f7f4e]); // the green of the bamboo culms
/** Where a stalk, reed or pad may stand: inside the bounds and clear of the rim, clear of the paths, the hut's clearing and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = BAMBOOMIST_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false; // the rim
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds a path
  if (Math.hypot(x - HUT.x, z - HUT.z) < 4 + r) return false; // the hut's clearing
  if (Math.hypot(x - BAMBOOMIST_SPAWN.x, z - BAMBOOMIST_SPAWN.z) < 3) return false;
  return true;
}
export function bambooStalks() {
  const rnd = mulberry32(0xb0c1);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 400 && out.length < 70; i++) {
    const x = -40 + rnd() * 80, z = -31 + rnd() * 62;
    const s = 0.8 + rnd() * 0.5;
    if (!room(x, z, 0.3 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: CULMS[Math.floor(rnd() * CULMS.length)] }));
  }
  return out;
}
export function reeds() {
  const rnd = mulberry32(0x33d5);
  /** @type {{ x: number, z: number }[]} */
  const out = [];
  for (let i = 0; i < 300 && out.length < 40; i++) { // reeds grow along the stream's banks and the pond's edge
    const x = -40 + rnd() * 80, z = -31 + rnd() * 62;
    const nearStream = STREAM.points.some(([ax, az], i) => {
      if (i === STREAM.points.length - 1) return false;
      const [bx, bz] = STREAM.points[i + 1];
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) <= STREAM.width / 2 + 1.2;
    });
    const nearPond = Math.abs(Math.hypot(x - POND.x, z - POND.z) - POND.r) <= 1.2;
    if (!(nearStream || nearPond)) continue;
    if (!room(x, z, 0.2)) continue;
    out.push(freeze({ x: round2(x), z: round2(z) }));
  }
  return out;
}
export function lilyPads() {
  const rnd = mulberry32(0x11a7);
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (let i = 0; i < 120 && out.length < 12; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * (POND.r - 1);
    const x = POND.x + Math.cos(a) * d, z = POND.z + Math.sin(a) * d;
    const r = 0.3 + rnd() * 0.25;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < r + p.r + 0.4)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), r: round2(r) }));
  }
  return out;
}

// ---- everything solid -----------------------------------------------------------------------------------------------------------------------------------------------------------
/** The tea hut's room and its stilt feet, as { x, z, r } circles; the veranda faces the boardwalk and stays open. The bamboo, the reeds, the lily pads, the chime posts and the heron post are not solid (the bamboo is a fog-hidden wall, the posts are thin landmarks), so the hut is the only solid structure; nothing solid stands on a path. */
export function bambooMistColliders() {
  return [
    { x: 23, z: 26, r: 2 }, // the hut's room: a circle that holds its 3 x 2.5 m plan, on the deck's east side
    { x: 20.2, z: 24.25, r: 0.3 }, { x: 24.5, z: 24.25, r: 0.3 }, // the hut's stilt feet (deck corners), never a perch; clear of the boardwalk's end
    { x: 20.2, z: 27.75, r: 0.3 }, { x: 24.5, z: 27.75, r: 0.3 },
  ];
}

// ---- the look (a cool fixed early evening; the fog is the horizon) ------------------------------------------------------------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xafbfb8, horizon: 0xcfd8d0, // a cool grey-green sky and mist
  bamboo: 0x6f8f5a, culm: 0x7da065, water: 0x8fa39a, // the grove's green, the still water
  wood: 0x8a6f52, plank: 0xa08464, // the boardwalk's planks
});
export const BAMBOOMIST_POIS = freeze([
  [-34, 26], // the spawn, on the arrival landing
  [-14, 3], // the stream crossing and the bridge
  [-17, 2.6], // the heron post
  [-4, -24], // the grove lookout
  [14, -14], // the fog bank
  [20.4, 26], // the tea hut's veranda
  [14, 17], // the pond
  [-1.2, -23], // chime post A (at -3, -23 it stood on the lookout platform)
  [13, 0], // chime post B, on the stream's near bank
  [-38, 17], // chime post C
].map(([x, z]) => freeze({ x, z })));

// ---- the ground: the boards are a low raised deck the walk reads (src/ground.js) ----------------------------------------------------------------------------------------------------------
export const FOG_PAD = freeze({ x: 14, z: -14, w: 3 }); // the fog bank's pad of boards, a 3 x 3 m square at the loop's far corner
export const BOARD_Y = 0.1; // the boards stand 0.1 m above the ground (the spec says 0.35): a rim under 0.12 m is a legal step, so she walks on and off the boards freely and nothing is a wall; a 0.35 m rim would be one
/** Every strip of boards as a ground record, with a disc at each bend so a corner has no notch; the lookout's 3 x 3 platform and the hut's deck are strips too. */
export function bambooMistGroundSpec() {
  const strips = [];
  const discs = [];
  for (const g of PATHS) {
    for (const [x0, z0, x1, z1] of g.segs) strips.push({ x0, z0, x1, z1, width: g.w, y: BOARD_Y });
    for (const [x0, z0, x1, z1] of g.segs) for (const [x, z] of [[x0, z0], [x1, z1]]) discs.push({ x, z, r: g.w / 2, y: BOARD_Y });
  }
  const L = LOOKOUT;
  strips.push({ x0: L.x, z0: L.z - L.platform.d / 2, x1: L.x, z1: L.z + L.platform.d / 2, width: L.platform.w, y: BOARD_Y });
  strips.push({ x0: FOG_PAD.x, z0: FOG_PAD.z - FOG_PAD.w / 2, x1: FOG_PAD.x, z1: FOG_PAD.z + FOG_PAD.w / 2, width: FOG_PAD.w, y: BOARD_Y });
  strips.push({ x0: HUT.x - HUT.deck.w / 2, z0: HUT.z, x1: HUT.x + HUT.deck.w / 2, z1: HUT.z, width: HUT.deck.d, y: BOARD_Y });
  return { base: 0, strips, discs, ceilings: [] };
}
export const BAMBOOMIST_GROUND = createGround(bambooMistGroundSpec());

/** How far (x, z) is past the stream's edge (negative: in it); the stream's banks are where the boardwalk's rails go. */
export function streamGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (let i = 0; i < STREAM.points.length - 1; i++) {
    const [ax, az] = STREAM.points[i];
    const [bx, bz] = STREAM.points[i + 1];
    const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
    best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - STREAM.width / 2);
  }
  return best;
}
