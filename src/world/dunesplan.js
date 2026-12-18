// =============================================================================
// DUNE OASIS: THE PLAN (slice 1, the place). The numbers of the walkable place: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded
// streams). dunes.js and the stage draw from these; test/dunes.contract.test.js reads them. North is -z, east is +x, heights are metres over the sand's zero.
// docs/superpowers/specs/2026-12-09-dune-oasis-design.md sections 2 and 5. 96 x 84 m: a broad crest in the north-west (the slide's start, later), a palm-ringed pool in the
// south-east, a ruined stone gate in the north-east, the caravan camp in the south-west. NO cliff edges: the crest is 6 m with a slope under 30 degrees, every dune top is rounded.
// =============================================================================

import { STEP_MAX, MAX_GRADE, SUBSTEP, LEVEL_TOL, groundTilt } from '../ground.js';
import { mulberry32 } from '../rng.js';

export const DUNES_NAME = 'Dune Oasis';
export const DUNES_BOUNDS = Object.freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 }); // 96 x 84 m (the Reef's size)
export const DUNES_SPAWN = Object.freeze({ x: 0, z: 35 });
export const GROUND_SIZE = 220; // the drawn sand reaches 110 m from the middle; the walk stops at the bounds and the dunes beyond close the view
export const MAX_SLOPE = 0.55; // rise over run, anywhere in the walk: tan 30 degrees is 0.577, so no sand ledge ever exceeds 30 degrees (design section 5, rule 1)

/** @param {number} t */
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// ---- the places ------------------------------------------------------------------------------------------------------------
export const POOL = Object.freeze({ x: 22, z: 17, rx: 7.6, rz: 5.4, yaw: 0.45 }); // an ellipse of water, flat, a shallow hollow in the sand
export const CAMP = Object.freeze({ x: -24, z: 17, r: 9 }); // the caravan camp: a flat floor of packed sand round the fire
export const FIRE = Object.freeze({ x: -24, z: 17 });
export const GATE = Object.freeze({ x: 31, z: -24, yaw: -0.2 }); // the ruined gate's platform; it faces south (towards the pool)
export const CREST = Object.freeze({ x: -26, z: -23, h: 6 }); // the big dune's top (the slide's start in slice 2)
export const COURT = Object.freeze({ x: 0, z: 35, r: 7 }); // the arrival court
/** Flat places: the sand is level inside r and blends into the dunes over BLEND metres. */
export const FLATS = Object.freeze([
  Object.freeze({ id: 'court', x: COURT.x, z: COURT.z, r: COURT.r }),
  Object.freeze({ id: 'camp', x: CAMP.x, z: CAMP.z, r: CAMP.r }),
  Object.freeze({ id: 'pool', x: POOL.x, z: POOL.z, r: 10 }),
  Object.freeze({ id: 'gate', x: GATE.x, z: GATE.z, r: 8 }),
]);
const BLEND = 8;

// ---- the dunes -------------------------------------------------------------------------------------------------------------
// One asymmetric mound each: a long gentle back (windward, west) and a shorter, steeper face (the lee, east), rounded on top: h * (1 - t^2)^2 with t the distance in the
// dune's own units. The steepest slope of one mound is 1.54 h / radius; the list is tuned so the sum stays under MAX_SLOPE (the contract test measures it).
/** @param {number} x @param {number} z @param {number} h @param {number} back @param {number} face @param {number} side @param {number} yaw */
const D = (x, z, h, back, face, side, yaw) => Object.freeze({ x, z, h, back, face, side, yaw });
export const DUNES = Object.freeze([
  D(CREST.x, CREST.z, CREST.h, 24, 19, 19, 0.12), // the big crest
  D(-6, -33, 3.2, 17, 13, 17, -0.2), // the north dune (a spring hides behind it, later)
  D(-43, 0, 3.4, 16, 12, 17, 0.25), // the west hollow's far wall
  D(-6, -9, 2.8, 15, 11, 15, -0.25),
  D(14, -8, 3.4, 16, 12, 16, 0.3),
  D(42, -2, 4, 17, 14, 18, -0.1),
  D(41, 31, 3.2, 15, 12, 15, 0.2),
  D(-43, 33, 3.2, 15, 12, 15, 0.0),
  D(-3, 14, 2.6, 15, 11, 13, 0.35), // a swell between the camp and the pool, the first ridge she sees from the court
]);
/** @param {{ x: number, z: number, h: number, back: number, face: number, side: number, yaw: number }} d @param {number} x @param {number} z */
function mound(d, x, z) {
  const c = Math.cos(d.yaw); const s = Math.sin(d.yaw);
  const u = (x - d.x) * c + (z - d.z) * s; // along the wind (towards the lee)
  const v = -(x - d.x) * s + (z - d.z) * c;
  const t2 = (u / (u < 0 ? d.back : d.face)) ** 2 + (v / d.side) ** 2;
  if (t2 >= 1) return 0;
  const k = 1 - t2;
  return d.h * k * k;
}
/** Past the walk's edge the dunes rise into a far horizon of their own, so the view is closed by sand, not by a wall. */
/** @param {number} x @param {number} z */
function rim(x, z) {
  const dx = Math.max(DUNES_BOUNDS.minX - x, 0, x - DUNES_BOUNDS.maxX);
  const dz = Math.max(DUNES_BOUNDS.minZ - z, 0, z - DUNES_BOUNDS.maxZ);
  const out = Math.hypot(dx, dz);
  if (out <= 0) return 0;
  const ang = Math.atan2(z, x);
  return (5 + 4 * Math.sin(ang * 3 + 0.7) + 2 * Math.sin(ang * 7 + 2)) * smooth(out / 26);
}
/** The sand's height at (x, z). Defined everywhere (the drawn ground goes past the bounds). */
/** @param {number} x @param {number} z */
export function duneY(x, z) {
  let y = 0;
  for (const d of DUNES) y += mound(d, x, z);
  let flat = 1;
  for (const f of FLATS) flat = Math.min(flat, smooth((Math.hypot(x - f.x, z - f.z) - f.r) / BLEND));
  return y * flat + rim(x, z);
}

const EPS = 0.25;
/** The ground in the shape the walk reads (src/ground.js's), made from the function above; a step legal under the same rule as every raised ground. */
export function createDunesGround() {
  const y = duneY;
  /** @param {number} ax @param {number} az @param {number} bx @param {number} bz */
  function canStep(ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.sqrt(dx * dx + dz * dz);
    if (len === 0) return true;
    const n = Math.max(1, Math.ceil(len / SUBSTEP - 1e-9));
    const seg = len / n;
    const tol = STEP_MAX + MAX_GRADE * seg;
    let prev = y(ax, az);
    for (let i = 1; i <= n; i++) {
      const cur = y(ax + (dx * i) / n, az + (dz * i) / n);
      if (Math.abs(cur - prev) > tol) return false;
      prev = cur;
    }
    return true;
  }
  /** @param {number} px @param {number} pz @param {{ x: number, z: number }} pos */
  function slide(px, pz, pos) {
    if (canStep(px, pz, pos.x, pos.z)) return false;
    if (canStep(px, pz, pos.x, pz)) pos.z = pz;
    else if (canStep(px, pz, px, pos.z)) pos.x = px;
    else { pos.x = px; pos.z = pz; }
    return true;
  }
  const self = Object.freeze({
    flat: false,
    y,
    ceil: () => Infinity, // open sky: no real ceiling
    canStep,
    slide,
    /** @param {number} ax @param {number} az @param {number} bx @param {number} bz */
    sameLevel: (ax, az, bx, bz) => Math.abs(y(ax, az) - y(bx, bz)) <= LEVEL_TOL,
    /** @param {number} x @param {number} z @param {{ x: number, z: number }} out */
    gradient(x, z, out) {
      out.x = (y(x + EPS, z) - y(x - EPS, z)) / (2 * EPS);
      out.z = (y(x, z + EPS) - y(x, z - EPS)) / (2 * EPS);
      return out;
    },
    /** @param {number} x @param {number} z @param {number} yaw @param {{ pitch: number, roll: number }} out */
    tilt: (x, z, yaw, out) => groundTilt(self, x, z, yaw, out),
  });
  return self;
}

// ---- the pool and its palms ------------------------------------------------------------------------------------------------
/** Is (x, z) inside the pool's water (an ellipse), grown by `grow` metres? */
/** @param {number} x @param {number} z @param {number} [grow] */
export function inPool(x, z, grow = 0) {
  const c = Math.cos(POOL.yaw); const s = Math.sin(POOL.yaw);
  const u = (x - POOL.x) * c + (z - POOL.z) * s;
  const v = -(x - POOL.x) * s + (z - POOL.z) * c;
  return (u / (POOL.rx + grow)) ** 2 + (v / (POOL.rz + grow)) ** 2 <= 1;
}
/** A point on the pool's shore: angle a (radians), `off` metres out from the water's edge. */
/** @param {number} a @param {number} off */
export function shore(a, off) {
  const c = Math.cos(POOL.yaw); const s = Math.sin(POOL.yaw);
  const u = Math.cos(a) * (POOL.rx + off); const v = Math.sin(a) * (POOL.rz + off);
  return [POOL.x + u * c - v * s, POOL.z + u * s + v * c];
}
/** How far a palm's top stands off its foot, in lean x height: kept modest so a trunk's whole footprint is inside its colliders (test/solidprops.test.js). */
export const LEAN_K = 0.75;
/** A palm: x, z, height (m), lean (radians) and its direction, a seed for the little differences. */
/** @param {number} x @param {number} z @param {number} h @param {number} lean @param {number} dir */
const PALM = (x, z, h, lean, dir) => Object.freeze({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, h, lean, dir });
export const PALMS = Object.freeze([
  // the ring round the pool (the north-west side, towards the camp, is left open: the way in)
  ...[[0.2, 5.6, 0.15], [0.85, 6.4, 0.2], [1.5, 5.2, -0.1], [2.2, 6.8, 0.22], [2.85, 5.8, 0.12], [3.7, 6.2, -0.18], [4.4, 5.0, 0.2], [5.15, 6.6, 0.16], [5.8, 5.5, -0.12]]
    .map(([a, h, lean], i) => { const [x, z] = shore(a, 2.4 + (i % 3) * 0.7); return PALM(x, z, h, lean, a + Math.PI); }),
  // two at the camp, a pair at the arrival court, one at the gate, one lone palm on a dune
  PALM(-34, 14.5, 5.4, 0.18, 1.2), PALM(-18.8, 21.6, 5.9, 0.14, 4.4),
  PALM(-5.6, 38.6, 5.2, 0.16, 0.4), PALM(5.4, 38.9, 6.0, 0.2, 3.1),
  PALM(24.2, -19.6, 4.8, 0.25, 2.2),
  PALM(-5.5, -4.5, 4.4, 0.2, 5.5),
]);

// ---- the camp (static) -----------------------------------------------------------------------------------------------------
/** A bell tent: x, z, radius, height, which way its door faces (yaw, radians), and its two stripe colours. */
/** @param {number} x @param {number} z @param {number} r @param {number} h @param {number} yaw @param {number} a @param {number} b */
const TENT = (x, z, r, h, yaw, a, b) => Object.freeze({ x, z, r, h, yaw, a, b });
export const TENTS = Object.freeze([
  TENT(-30.2, 21.2, 2.5, 3.0, 0.7, 0xc2563a, 0xf1e4c6),
  TENT(-18.2, 12.6, 2.3, 2.8, -2.4, 0x2f4f86, 0xf1e4c6),
  TENT(-29.4, 10.4, 2.0, 2.5, 1.0, 0xd9a13a, 0xf6ecd2),
  TENT(-17.4, 22.4, 2.1, 2.6, -0.8, 0xa94b63, 0xf1e4c6),
]);
export const AWNING = Object.freeze({ x: -24, z: 24.6, w: 5.6, d: 3.2, yaw: 0.04 }); // an open sunshade over the carpets and the cooking things
export const JARS = Object.freeze([[-22.2, 11.8, 0.55], [-21.4, 12.4, 0.42], [-20.8, 11.4, 0.5], [-15.6, 20.4, 0.46], [-15.0, 21.0, 0.38]].map(([x, z, s]) => Object.freeze({ x, z, s }))); // the water jars
export const TROUGH = Object.freeze({ x: -14.2, z: 17.8, yaw: 1.5 }); // where the camel will drink and rest (slice 3): a trough and a heap of straw, nothing alive yet
export const CRATES = Object.freeze([[-26.2, 25.8, 0.5, 0.3], [-25.2, 26.1, 0.42, -0.2], [-21.6, 25.7, 0.46, 0.5]].map(([x, z, s, yaw]) => Object.freeze({ x, z, s, yaw })));

// ---- the ruined gate -------------------------------------------------------------------------------------------------------
// A sandstone platform (1 m high, 6.4 x 4.2 m) with a broken stair of 0.25 m risers on its south-west face, one tall pillar, one broken pillar and a fallen lintel. Slice 1 draws it
// and fences it with colliders (the stair needs the climbing code, slice 3); nothing is a gap she must cross.
export const GATE_PLATFORM = Object.freeze({ w: 6.4, d: 4.2, h: 1.0 });
export const GATE_STEPS = Object.freeze({ n: 4, rise: 0.25, tread: 0.8, w: 3.2 });
/** @param {number} lx @param {number} lz */
export const gateToWorld = (lx, lz) => [GATE.x + lx * Math.cos(GATE.yaw) + lz * Math.sin(GATE.yaw), GATE.z - lx * Math.sin(GATE.yaw) + lz * Math.cos(GATE.yaw)];

// ---- rocks, flora, the far buttes --------------------------------------------------------------------------------------------
/** Sandstone boulders: x, z, size, yaw. The big ones are solid. */
/** @param {number} x @param {number} z @param {number} s @param {number} yaw */
const ROCK = (x, z, s, yaw) => Object.freeze({ x, z, s, yaw });
export const ROCKS = Object.freeze([
  ROCK(-37, -6, 1.9, 0.3), ROCK(-35.4, -4.4, 1.0, 1.1), ROCK(-12, -30, 1.6, 2.1), ROCK(20, -36, 2.1, 0.8), ROCK(19, -34, 1.0, 2.4), ROCK(38, 12, 1.5, 0.2),
  ROCK(-12, 33, 1.3, 1.7), ROCK(40, -14, 1.2, 0.9), ROCK(-4, -22, 1.1, 0.4), ROCK(8, 4, 1.0, 2.8),
]);
/** The buttes beyond the walk: flat-topped sandstone stacks on the horizon (x, z, radius, height). Never inside the bounds. */
export const BUTTES = Object.freeze([[-78, -20, 9, 22], [-92, 12, 7, 15], [-60, -58, 11, 18], [66, -52, 8, 16], [86, -14, 10, 24], [92, 28, 6, 13], [20, -80, 12, 20], [-30, 74, 8, 14], [60, 70, 9, 17]]
  .map(([x, z, r, h]) => Object.freeze({ x, z, r, h })));

/** A seeded scatter of dry tufts on the dunes: out of the flat places, the pool and the paths of the camp. */
export function tufts(count = 70) {
  const rng = mulberry32(0xd0e5);
  /** @type {{ x: number, z: number, s: number, yaw: number }[]} */ const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const x = DUNES_BOUNDS.minX + 3 + rng() * (DUNES_BOUNDS.maxX - DUNES_BOUNDS.minX - 6);
    const z = DUNES_BOUNDS.minZ + 3 + rng() * (DUNES_BOUNDS.maxZ - DUNES_BOUNDS.minZ - 6);
    if (FLATS.some((f) => Math.hypot(x - f.x, z - f.z) < f.r + 1.5) || inPool(x, z, 3)) continue; // the flat places stay clean sand
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: 0.7 + rng() * 0.8, yaw: rng() * 6.28 });
  }
  return out;
}
/** Reeds and sedge at the pool's edge: x, z, size. */
export function reeds() {
  const rng = mulberry32(0x5ee5);
  /** @type {{ x: number, z: number, s: number }[]} */ const out = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rng() * 0.2;
    if (a > 3.9 && a < 5.0) continue; // the open beach on the north-west shore, where she comes down to drink
    const [x, z] = shore(a, 0.2 + rng() * 0.6);
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: 0.7 + rng() * 0.7 });
  }
  return out;
}

// ---- the arrival, the places of interest, the look --------------------------------------------------------------------------
export const CAIRNS = Object.freeze([[-3.4, 30.6, 0], [3.4, 30.6, 1]].map(([x, z, k]) => Object.freeze({ x, z, k }))); // two waymark stacks of flat stones, a pennant between
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race, so four
export const DUNES_POIS = Object.freeze([[POOL.x - 9, POOL.z - 2], [CAMP.x + 3, CAMP.z + 3], [GATE.x - 6, GATE.z + 6], [CREST.x + 13, CREST.z + 19]].map(([x, z]) => Object.freeze({ x: Math.round(x), z: Math.round(z) })));
// a warm, bright, hazy day: pale blue overhead into a cream-gold horizon the fog fades to
export const LOOK = Object.freeze({ top: 0x6aaee6, horizon: 0xf3dcae, sand: 0xdfb77a, lee: 0xbb7f4f, packed: 0xbf9560, wet: 0x9c7c50, water: 0x2fb5c4, shallow: 0x8fe0d4, bounce: 0xe6c88e, fogNear: 55, fogFar: 190 });

// ---- everything solid --------------------------------------------------------------------------------------------------------
/** Circles filling a rectangle (centre, size, yaw), no wider than `r` apart, so nothing of it can be stood in. */
/** @param {number} cx @param {number} cz @param {number} w @param {number} d @param {number} yaw @param {number} r */
export function rectColliders(cx, cz, w, d, yaw, r) {
  const nw = Math.max(1, Math.ceil(w / (r * 1.5))); const nd = Math.max(1, Math.ceil(d / (r * 1.5)));
  const c = Math.cos(yaw); const s = Math.sin(yaw);
  const out = [];
  for (let i = 0; i < nw; i++) {
    for (let j = 0; j < nd; j++) {
      const lx = -w / 2 + (w * (i + 0.5)) / nw; const lz = -d / 2 + (d * (j + 0.5)) / nd;
      out.push(Object.freeze({ x: Math.round((cx + lx * c + lz * s) * 100) / 100, z: Math.round((cz - lx * s + lz * c) * 100) / 100, r }));
    }
  }
  return out;
}
const C = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => Object.freeze({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r });
export const dunesColliders = () => [
  ...PALMS.flatMap((p) => [0, 0.5, 0.75, 1].map((t) => C(p.x + Math.cos(p.dir) * p.lean * p.h * t * t * LEAN_K, p.z + Math.sin(p.dir) * p.lean * p.h * t * t * LEAN_K, t === 0 ? 0.4 : 0.3))), // the trunk is solid where it leans: a circle at its foot, middle and top
  ...TENTS.map((t) => C(t.x, t.z, t.r * 1.02)),
  // the awning's four posts, the cooking fire and its stones, the jars, the crates, the trough
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => C(AWNING.x + i * (AWNING.w / 2 - 0.2), AWNING.z + j * (AWNING.d / 2 - 0.2), 0.25)),
  C(FIRE.x, FIRE.z, 0.85),
  ...JARS.map((j) => C(j.x, j.z, 0.5 * (j.s / 0.5) * 0.85)),
  ...CRATES.map((k) => C(k.x, k.z, k.s * 0.9)),
  ...rectColliders(TROUGH.x, TROUGH.z, 0.9, 2.6, TROUGH.yaw, 0.55),
  // the gate: the platform and its stair fenced (slice 3 makes the stair climbable), the pillars, the fallen stones
  ...gateColliders(),
  ...ROCKS.filter((r) => r.s >= 0.9).map((r) => C(r.x, r.z, r.s * 0.75)),
  ...CAIRNS.map((c) => C(c.x, c.z, 0.55)),
];
function gateColliders() {
  const [px, pz] = gateToWorld(0, 0);
  const g = rectColliders(px, pz, GATE_PLATFORM.w, GATE_PLATFORM.d, GATE.yaw, 0.8);
  const [sx, sz] = gateToWorld(0, GATE_PLATFORM.d / 2 + (GATE_STEPS.n * GATE_STEPS.tread) / 2);
  g.push(...rectColliders(sx, sz, GATE_STEPS.w, GATE_STEPS.n * GATE_STEPS.tread, GATE.yaw, 0.7));
  const [lx, lz] = gateToWorld(-5.2, 3.6); g.push(C(lx, lz, 0.9)); // a fallen lintel stone
  return g;
}
