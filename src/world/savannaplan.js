// =============================================================================
// SUNSET SAVANNA (slice 1: layout + trail). Every coordinate of the walkable savanna: the watering hole, the kopje (rock outcrop),
// the tall-grass patch, the gazelle ribbon line, the acacias, the safari trail loop and its stops, Zuri's den at the kopje's foot,
// and the cat's arrival: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use a seeded stream).
// savanna.js draws from these; test/savanna.contract.test.js reads them. North is -z, east is +x, metres.
// =============================================================================

import { mulberry32 } from '../rng.js';

export const SAVANNA_NAME = 'Sunset Savanna';
export const SAVANNA_BOUNDS = Object.freeze({ minX: -55, maxX: 55, minZ: -55, maxZ: 55 });
export const SAVANNA_SPAWN = Object.freeze({ x: -40, z: 45 }); // arrival on the dusty track from the south-west corner

const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- Watering hole (centre): a round pool the water code can draw, a pale mud ring round it -------------------------------------
export const HOLE = Object.freeze({ cx: 0, cz: 0, r: 9, shallow: 2.2, mudR: 12.5 });

// ---- Kopje (a stepped rock outcrop, north-west): three rock tops the cat hops up, each a collider and a perch ----------------------
export const KOPJE = Object.freeze({
  baseX: -31, baseZ: -27,
  // The tiers stand 2.2 m apart and the first perch is on its rock's rim (px, pz), because an ordinary cat hops to a low perch (under 1 m) only from within 1.2 m of it, and to a higher one (up to 2.6 m
  // away, at most 1.6 m up) from the perch she is on: slice 1's tiers were 4 m apart with the perch at each middle, and no cat could climb them (test/savanna.contract.test.js "climbs the kopje").
  tiers: Object.freeze([
    Object.freeze({ x: -26.5, z: -24.5, r: 1.3, y: 0.8, px: -27.21, pz: -23.79 }),
    Object.freeze({ x: -28, z: -26, r: 1.4, y: 1.6 }),
    Object.freeze({ x: -30.1, z: -25.4, r: 1.3, y: 2.4 }), // the top: the lookout
  ]),
  back: Object.freeze({ x: -31, z: -32, r: 2.2, h: 3.0 }), // the big boulder behind the tiers
});
/** Loose stones about the kopje's foot. The big two (h over 0.3) are solid and carry colliders; the rest lie flat, paw-high litter the cat walks over. */
export const STONES = /** @type {readonly { x: number, z: number, r: number, h: number, dark?: boolean }[]} */ (Object.freeze([
  Object.freeze({ x: -35.5, z: -29.5, r: 1.8, h: 2.2, dark: true }),
  Object.freeze({ x: -35.6, z: -22.6, r: 1.0, h: 1.1, dark: true }), // the lintel over the den
  Object.freeze({ x: -23.5, z: -22.5, r: 0.7, h: 0.22 }), Object.freeze({ x: -26, z: -21, r: 0.55, h: 0.2 }), Object.freeze({ x: -36.5, z: -19, r: 0.9, h: 0.22 }),
  Object.freeze({ x: -34, z: -34, r: 1.0, h: 0.22 }), Object.freeze({ x: -28, z: -31, r: 0.8, h: 0.22 }),
]));
export const KOPJE_TOP = KOPJE.tiers[2];
export const KOPJE_DEN = Object.freeze({ x: -35, z: -21, r: 0.8 }); // Zuri's den: a hollow mouth at the kopje's foot

// ---- Tall-grass patch (south-east, the stalk job's) and the gazelle ribbon line ------------------------------------------------
export const TALL_GRASS_PATCH = Object.freeze({ minX: 36, maxX: 48, minZ: 30, maxZ: 38 });
export const RIBBON_LINE = Object.freeze({ x1: 2, z1: 47, x2: 42, z2: 47, poleR: 0.25 }); // a flat 40 m run between two painted poles

// ---- The safari trail: a closed loop of about 210 m, a spur in from the arrival, and five stops -------------------------------------
const LOOP_N = 32;
const LOOP_EL = Object.freeze({ cx: 2, cz: 6, rx: 38, rz: 30, t0: 2.3 });
/** The loop's points in order (point 0 is where the spur joins it; the last joins back to the first). */
export const TRAIL_LOOP = Object.freeze(Array.from({ length: LOOP_N }, (_, i) => {
  const t = LOOP_EL.t0 + (i / LOOP_N) * Math.PI * 2;
  return Object.freeze({ x: r2(LOOP_EL.cx + Math.cos(t) * LOOP_EL.rx), z: r2(LOOP_EL.cz + Math.sin(t) * LOOP_EL.rz) });
}));
/** Trail pieces as [x1, z1, x2, z2] segments by width, in the form the trail drawer takes. */
export const TRAIL_PATHS = Object.freeze([
  Object.freeze({ w: 3.2, segs: Object.freeze(TRAIL_LOOP.map((p, i) => Object.freeze([p.x, p.z, TRAIL_LOOP[(i + 1) % LOOP_N].x, TRAIL_LOOP[(i + 1) % LOOP_N].z]))) }),
  Object.freeze({ w: 2.4, segs: Object.freeze([Object.freeze([-55, 52, SAVANNA_SPAWN.x, SAVANNA_SPAWN.z]), Object.freeze([SAVANNA_SPAWN.x, SAVANNA_SPAWN.z, TRAIL_LOOP[0].x, TRAIL_LOOP[0].z])]) }),
]);
/** The five stops, `s` the share of the loop from the gate (the later cart reads these). */
export const SAFARI_STOPS = Object.freeze([
  Object.freeze({ name: 'Gate', s: 0 }),
  Object.freeze({ name: 'Zebra Bend', s: 0.2 }),
  Object.freeze({ name: 'Giraffe Grove', s: 0.4 }),
  Object.freeze({ name: 'Rhino Rock', s: 0.65 }),
  Object.freeze({ name: 'Sundown Hole', s: 0.9 }),
]);

const distToSeg = (/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly number[]} */ s) => {
  const [ax, az, bx, bz] = s;
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
};
/** How far (x, z) is from the nearest trail centre line. */
export function trailDistance(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of TRAIL_PATHS) for (const s of g.segs) best = Math.min(best, distToSeg(x, z, s));
  return best;
}

// ---- Acacias (flat-topped trees): 28, seeded, kept off every landmark, the trail and each other ------------------------------------
/** @typedef {{ x: number, z: number, s: number }} Acacia */
function scatterAcacias() {
  const rnd = mulberry32(0x5a7a77a);
  /** @type {Acacia[]} */ const out = [];
  const clearOf = (/** @type {number} */ x, /** @type {number} */ z) =>
    Math.hypot(x - HOLE.cx, z - HOLE.cz) > HOLE.mudR + 4 &&
    Math.hypot(x - KOPJE.baseX, z - KOPJE.baseZ) > 9 &&
    Math.hypot(x - SAVANNA_SPAWN.x, z - SAVANNA_SPAWN.z) > 8 &&
    trailDistance(x, z) > 4 &&
    !(x > TALL_GRASS_PATCH.minX - 3 && x < TALL_GRASS_PATCH.maxX + 3 && z > TALL_GRASS_PATCH.minZ - 3 && z < TALL_GRASS_PATCH.maxZ + 3) &&
    !(x > RIBBON_LINE.x1 - 4 && x < RIBBON_LINE.x2 + 4 && Math.abs(z - RIBBON_LINE.z1) < 5);
  for (let tries = 0; out.length < 28 && tries < 4000; tries++) {
    const x = r2(SAVANNA_BOUNDS.minX + 5 + rnd() * 100), z = r2(SAVANNA_BOUNDS.minZ + 5 + rnd() * 100);
    const s = r2(0.85 + rnd() * 0.45);
    if (clearOf(x, z) && out.every((a) => Math.hypot(a.x - x, a.z - z) > 9)) out.push(Object.freeze({ x, z, s }));
  }
  return Object.freeze(out);
}
export const ACACIAS = scatterAcacias();

// ---- Colliders (solids: rock tops, the boulder, trunks, den, ribbon poles) -----------------------------------------------------
export function savannaColliders() {
  const cols = [];
  for (const t of KOPJE.tiers) cols.push({ x: t.x, z: t.z, r: t.r });
  cols.push({ x: KOPJE.back.x, z: KOPJE.back.z, r: KOPJE.back.r });
  for (const s of STONES) if (s.h > 0.3) cols.push({ x: s.x, z: s.z, r: r2(s.r * 1.05 - 0.3) }); // the drawn stone's middle is inside the collider and the cat's margin
  for (const a of ACACIAS) cols.push({ x: a.x, z: a.z, r: r2(0.35 * a.s) });
  cols.push({ x: KOPJE_DEN.x, z: KOPJE_DEN.z, r: KOPJE_DEN.r });
  cols.push({ x: RIBBON_LINE.x1, z: RIBBON_LINE.z1, r: RIBBON_LINE.poleR }, { x: RIBBON_LINE.x2, z: RIBBON_LINE.z2, r: RIBBON_LINE.poleR });
  return cols;
}

/** The perches: the three rock tops, one hop each, the top a lookout. */
export function savannaPerches() {
  return KOPJE.tiers.map((t, i) => ({ x: /** @type {{ px?: number }} */ (t).px ?? t.x, z: /** @type {{ pz?: number }} */ (t).pz ?? t.z, y: t.y, kind: 'stone', ...(i === 2 ? { label: 'the lookout rock', vantage: true } : {}) }));
}

// ---- The look: a low orange sun, a warm haze, golden grass --------------------------------------------------------------------
export const LOOK = Object.freeze({
  top: 0x6d7fb0, horizon: 0xf3b36a, // a dusk-blue dome melting into an orange horizon
  grass: 0xd2b45a, soil: 0x9a7a4c, mud: 0xa88a60, mudWet: 0x7a6044, rock: 0xb39a78, rockDark: 0x8f7658,
  bark: 0x5a4632, leaf: 0x66702f, leafLight: 0x8a8a3c, tuft: 0xdcbf62, tuftDry: 0xc29b48, haze: 0xb8946a,
  sunColor: 0xffa24a, sunIntensity: 1.0, hemiSky: 0xf0cfa0, hemiIntensity: 0.7, envScale: 0.55, fogNear: 45, fogFar: 150,
});

// ---- Points of interest (where the walk's pointer and photo goals may look) --------------------------------------------------------
export const SAVANNA_POIS = Object.freeze([
  [SAVANNA_SPAWN.x, SAVANNA_SPAWN.z], // arrival
  [KOPJE.tiers[0].x + 3, KOPJE.tiers[0].z - 1.5], // the foot of the lookout rock
  [HOLE.cx, HOLE.cz + HOLE.r + 1.5], // the hole's near bank
  [24, -14], // an acacia grove
  [KOPJE_DEN.x, KOPJE_DEN.z + 2], // Zuri's den
  [42, 34], // the tall grass
].map(([x, z]) => Object.freeze({ x, z })));

// ---- Ground tint: golden swells of paler and deeper grass, pale earth round the hole, the tall patch ---------------------------------
export function savannaGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.92 + 0.11 * Math.sin(x * 0.11 + Math.sin(z * 0.09) * 2) * Math.cos(z * 0.13 - x * 0.05) + 0.07 * Math.sin(x * 0.85 + z * 0.3) * Math.sin(z * 0.9 - x * 0.2);
  const w = Math.sin(x * 0.23 + 1.7) * Math.cos(z * 0.19 - 0.6) + 0.5 * Math.sin(x * 0.41 - z * 0.37), c = [m * (1 + 0.1 * w), m * (0.99 + 0.07 * w), m * (0.9 - 0.16 * w)]; // (w: swells of olive-green grass and of dry ochre earth, about 25 m across)
  const d = Math.hypot(x - HOLE.cx, z - HOLE.cz);
  if (d < HOLE.mudR + 3) { // the earth round the hole fades out into the grass
    const k = Math.max(0, Math.min(1, (HOLE.mudR + 3 - d) / 4)) * 0.7;
    c[0] += (0.72 - c[0]) * k; c[1] += (0.62 - c[1]) * k; c[2] += (0.46 - c[2]) * k;
  }
  const P = TALL_GRASS_PATCH;
  if (x > P.minX && x < P.maxX && z > P.minZ && z < P.maxZ) { c[0] *= 1.04; c[1] *= 1.02; c[2] *= 0.8; }
  return c;
}
