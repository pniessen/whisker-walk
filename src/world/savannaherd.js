// =============================================================================
// SUNSET SAVANNA (slice 2a: life). THE HERDS AS PURE DATA. Three species (wildebeest, zebra, gazelle) in three herds, each a leader and followers on a seeded closed route, plus the
// six drinkers on the hole's bank and the lost calf's spots. No THREE, no clock, no Math.random: where an animal is depends on the walk's time `t` alone, so the level of detail
// (savannalife.js) only changes how an animal is drawn, never where it is, and a job reads the same positions the picture shows. Design 2026-12-09, sections 5a and 13.3.
// North is -z, east is +x, metres. The yaw an animal has is the heading atan2(dx, dz) (the drawn animals face +z at yaw 0).
// =============================================================================

import { mulberry32 } from '../rng.js';
import * as P from './savannaplan.js';

/** The three herd species: how many in all (drinkers and route walkers together) and the pace of a walker, m/s. */
export const SPECIES = Object.freeze({
  wildebeest: Object.freeze({ id: 0, n: 24, drinkers: 2, pace: 1.0, spread: 26, width: 1.8 }),
  zebra: Object.freeze({ id: 1, n: 20, drinkers: 2, pace: 1.25, spread: 26, width: 2.2 }),
  gazelle: Object.freeze({ id: 2, n: 16, drinkers: 2, pace: 1.7, spread: 18, width: 1.8 }),
});
export const SPECIES_NAMES = Object.freeze(/** @type {const} */ (['wildebeest', 'zebra', 'gazelle']));
/** The moving herd in all (the mid level's pool; every one of them is also a possible near animal or a far dot). */
export const HERD_TOTAL = SPECIES.wildebeest.n + SPECIES.zebra.n + SPECIES.gazelle.n;

// ---- Levels of detail (design 5a) -------------------------------------------------------------------------------------------------
export const LOD = Object.freeze({ near: 25, far: 70, band: 3, nearCap: 12, nearMax: 28 });
const sm = (/** @type {number} */ u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** How much of an animal is drawn at each level at distance `d`: the near 3-D body, the mid cut-out and the far dot, cross-fading over a few metres at each border (the tree fade's idea). */
export function lodWeights(/** @type {number} */ d, /** @type {{ near: number, mid: number, far: number }} */ out = { near: 0, mid: 0, far: 0 }) {
  const b = LOD.band;
  out.near = 1 - sm((d - (LOD.near - b)) / (2 * b));
  out.mid = sm((d - (LOD.near - b)) / (2 * b)) * (1 - sm((d - (LOD.far - b)) / (2 * b)));
  out.far = sm((d - (LOD.far - b)) / (2 * b));
  return out;
}

// ---- Routes: closed polylines, softened (Chaikin) and measured ---------------------------------------------------------------------
/** @typedef {{ pts: readonly (readonly [number, number])[], cum: readonly number[], len: number }} Route */
function chaikin(/** @type {readonly (readonly [number, number])[]} */ pts, /** @type {number} */ rounds) {
  let p = pts;
  for (let r = 0; r < rounds; r++) {
    /** @type {[number, number][]} */ const q = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = q;
  }
  return p;
}
/** Pushes route points clear of every collider (a trunk, a rock), the hole's mud and the bounds by `room` metres (the herd's half width and a margin), then smooths: a herd walks round, never through. */
function relax(/** @type {[number, number][]} */ pts, /** @type {number} */ room) {
  const B = P.SAVANNA_BOUNDS, loop = P.TRAIL_LOOP;
  // keep-out discs: trunks and rocks (their radius), the pool (its edge and 3 m), and the safari trail (6 m from its line, with the herd's own width, thinned to discs 3.5 m apart)
  /** @type {{ x: number, z: number, need: number }[]} */ const discs = P.savannaColliders().map((c) => ({ x: c.x, z: c.z, need: c.r + room + 0.9 }));
  discs.push({ x: P.HOLE.cx, z: P.HOLE.cz, need: P.HOLE.r + 2.5 + room });
  loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length]; for (let k = 0; k < 3; k++) discs.push({ x: a.x + ((b.x - a.x) * k) / 3, z: a.z + ((b.z - a.z) * k) / 3, need: 6.4 + room }); });
  const push = () => {
    for (const p of pts) {
      p[0] = Math.min(B.maxX - 1 - room, Math.max(B.minX + 1 + room, p[0]));
      p[1] = Math.min(B.maxZ - 1 - room, Math.max(B.minZ + 1 + room, p[1]));
      for (const c of discs) {
        const d = Math.hypot(p[0] - c.x, p[1] - c.z);
        if (d < c.need) { const k = c.need / (d || 1); p[0] = c.x + (p[0] - c.x) * k; p[1] = c.z + (p[1] - c.z) * k; }
      }
    }
  };
  for (let round = 0; round < 8; round++) {
    push();
    const was = pts.map((p) => /** @type {[number, number]} */ ([p[0], p[1]]));
    pts.forEach((p, i) => { const a = was[(i + pts.length - 1) % pts.length], b = was[(i + 1) % pts.length]; p[0] = (a[0] + p[0] * 2 + b[0]) / 4; p[1] = (a[1] + p[1] * 2 + b[1]) / 4; });
  }
  push();
  return pts;
}
function makeRoute(/** @type {readonly (readonly [number, number])[]} */ corners, /** @type {number} */ width) {
  const pts = relax(chaikin(corners, 2).map(([x, z]) => /** @type {[number, number]} */ ([x, z])), width).map(([x, z]) => /** @type {readonly [number, number]} */ (Object.freeze([Math.round(x * 100) / 100, Math.round(z * 100) / 100])));
  const cum = [0];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; cum.push(cum[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  return Object.freeze({ pts: Object.freeze(pts), cum: Object.freeze(cum), len: cum[pts.length] });
}
const ring = (/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ n) =>
  Array.from({ length: n }, (_, i) => /** @type {[number, number]} */ ([cx + Math.cos((i / n) * Math.PI * 2) * rx, cz + Math.sin((i / n) * Math.PI * 2) * rz]));

/** The wildebeest circle the hole, inside the trail; the zebra graze the north plains; the gazelle run the west edge. Each stays well off the trail, the hole's mud and every trunk. */
export const ROUTES = Object.freeze({
  wildebeest: makeRoute(ring(0, 19.5, 17, 3.5, 12), SPECIES.wildebeest.width),
  zebra: makeRoute([[8, -45], [26, -47], [45, -44], [48, -37], [34, -34], [14, -35], [3, -39]], SPECIES.zebra.width),
  gazelle: makeRoute([[-49, -40], [-45, -29], [-46, -12], [-45, 6], [-47, 22], [-50, 34], [-52, 22], [-51, 4], [-52, -14], [-51, -31]], SPECIES.gazelle.width),
});

/** The point and heading on a route at distance `s` along it (wraps). */
export function routeAt(/** @type {Route} */ route, /** @type {number} */ s, /** @type {{ x: number, z: number, hx: number, hz: number }} */ out = { x: 0, z: 0, hx: 0, hz: 1 }) {
  const L = route.len, d = ((s % L) + L) % L;
  let lo = 0, hi = route.pts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (route.cum[m] <= d) lo = m; else hi = m - 1; }
  const a = route.pts[lo], b = route.pts[(lo + 1) % route.pts.length];
  const seg = route.cum[lo + 1] - route.cum[lo] || 1, k = (d - route.cum[lo]) / seg;
  out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k;
  out.hx = (b[0] - a[0]) / seg; out.hz = (b[1] - a[1]) / seg;
  return out;
}

// ---- The animals -------------------------------------------------------------------------------------------------------------------
/** @typedef {{ species: number, kind: 'walker' | 'drinker', route: Route | null, behind: number, side: number, phase: number, spot: { x: number, z: number, yaw: number } | null }} Animal */
/** The six drinkers: where they stand on the hole's wet bank (angle from +x toward +z), two of each species, heads toward the water. */
const DRINK_ANGLES = Object.freeze([28, 62, 100, 140, 188, 330]);
export const DRINK_R = P.HOLE.r + 1.35;
/** @type {readonly { x: number, z: number, yaw: number, species: number }[]} */
export const DRINKERS = Object.freeze(DRINK_ANGLES.map((deg, i) => {
  const a = (deg * Math.PI) / 180, x = Math.round(Math.cos(a) * DRINK_R * 100) / 100, z = Math.round(Math.sin(a) * DRINK_R * 100) / 100;
  return Object.freeze({ x, z, yaw: Math.atan2(-x, -z), species: i % 3 });
}));

function makeAnimals() {
  const rnd = mulberry32(0x5a7a1f3);
  /** @type {Animal[]} */ const out = [];
  const names = SPECIES_NAMES;
  names.forEach((name, sp) => {
    const S = SPECIES[name];
    for (let k = 0; k < S.n; k++) {
      if (k < S.drinkers) {
        const d = DRINKERS.filter((x) => x.species === sp)[k];
        out.push({ species: sp, kind: 'drinker', route: null, behind: 0, side: 0, phase: rnd() * 6.28, spot: { x: d.x, z: d.z, yaw: d.yaw } });
      } else {
        const walkers = S.n - S.drinkers, u = (k - S.drinkers + rnd() * 0.9) / walkers;
        out.push({ species: sp, kind: 'walker', route: ROUTES[name], behind: u * S.spread, side: (rnd() - 0.5) * 2 * S.width, phase: rnd() * 6.28, spot: null });
      }
    }
  });
  return Object.freeze(out);
}
export const ANIMALS = makeAnimals();

/** The herd's leader's distance along the route at time `t`: a head start by species (so the three herds are not in step), then the species' pace. */
const START = Object.freeze([0.0, 0.35, 0.6]);
export const leaderS = (/** @type {number} */ sp, /** @type {number} */ t) => START[sp] * ROUTES[SPECIES_NAMES[sp]].len + SPECIES[SPECIES_NAMES[sp]].pace * t;

const tmp = { x: 0, z: 0, hx: 0, hz: 1 };
/**
 * Where animal `i` is at walk time `t`: writes { x, z, yaw } into `out`. Pure: the same (i, t) always gives the same pose, whatever is drawn.
 * A walker follows the leader `behind` metres back along the route and `side` metres to the side of it; a drinker stands on the bank.
 */
export function poseAt(/** @type {number} */ i, /** @type {number} */ t, /** @type {{ x: number, z: number, yaw: number }} */ out = { x: 0, z: 0, yaw: 0 }) {
  const a = ANIMALS[i];
  if (a.spot) { out.x = a.spot.x; out.z = a.spot.z; out.yaw = a.spot.yaw; return out; }
  const r = /** @type {Route} */ (a.route);
  routeAt(r, leaderS(a.species, t) - a.behind, tmp);
  out.x = tmp.x - tmp.hz * a.side; out.z = tmp.z + tmp.hx * a.side; // the side is the heading turned a quarter
  out.yaw = Math.atan2(tmp.hx, tmp.hz);
  return out;
}

/** The first walker of each species (job A twinkles over it). */
export const LEADERS = Object.freeze([0, 1, 2].map((sp) => ANIMALS.findIndex((a) => a.species === sp && a.kind === 'walker')));

/** The time a still frame shows (reduced motion holds the herds here; also the first frame of a walk): a fixed, seeded moment. */
export const STILL_T = 40;

// ---- The lost calf (job B) and the herd it is led home to ---------------------------------------------------------------------------
/** Three places the calf may have strayed to, all outside the trail on the east plain (the walk's seed picks one). */
export const CALF_SPOTS = Object.freeze([{ x: 45, z: -14 }, { x: 47, z: 12 }, { x: 44, z: -26 }].map((p) => Object.freeze(p)));
/** Where the herd waits for it: the south bank, among the drinkers (the calf is home when it stands within 1.5 m of this and she is near). */
export const CALF_HOME = Object.freeze({ x: -2, z: 14, r: 3 });
/** True where the calf will not step: the pool and its wet rim (the lead mover's `wet`, the Park's keep-out turned round). */
export const calfWet = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - P.HOLE.cx, z - P.HOLE.cz) < P.HOLE.r + 1.2;
// ---- The tall-grass butterfly (job C) -----------------------------------------------------------------------------------------------
/** Where the butterfly settles on the tall patch, in the order it flits (it moves on when she rushes). */
export const BUTTERFLY_SPOTS = Object.freeze([{ x: 42, z: 34 }, { x: 45.5, z: 36 }, { x: 38.5, z: 36.5 }, { x: 44, z: 31.5 }].map((p) => Object.freeze(p)));
export const BUTTERFLY_START = Object.freeze({ x: 33, z: 33 }); // the patch's west edge: the first step's spot

// ---- Seeing the herd (job A) -------------------------------------------------------------------------------------------------------
/**
 * Which species have an animal in a view from `from` looking along `yaw` (the camera's yaw, the view faces (-sin yaw, -cos yaw)), `fov` degrees wide, within `range` metres at time `t`.
 * A distance and angle test, never a count (design 4.A). Returns the species ids, sorted.
 */
export function speciesInView(/** @type {{ x: number, z: number }} */ from, /** @type {number} */ yaw, /** @type {number} */ fov, /** @type {number} */ range, /** @type {number} */ t) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), half = Math.cos(((fov / 2) * Math.PI) / 180), seen = new Set();
  const o = { x: 0, z: 0, yaw: 0 };
  for (let i = 0; i < ANIMALS.length; i++) {
    poseAt(i, t, o);
    const dx = o.x - from.x, dz = o.z - from.z, d = Math.hypot(dx, dz);
    if (d > 0.01 && d <= range && (dx * fx + dz * fz) / d >= half) seen.add(ANIMALS[i].species);
  }
  return [...seen].sort();
}
