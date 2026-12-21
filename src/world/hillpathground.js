// THE LONG HILL: THE GROUND. The walk reads shapes (src/ground.js): every leg of the climb is a few sloped or level strips (the path and a verge each side), the stops are level discs, and anything else is a drop (a wall to her), so
// she can never walk "under" the hillside. The drawn hill (terrainY) follows the same shapes and rises into a mossy bank at their edges, so what blocks her is something she can see. The numbers are all hillpathplan.js's.
import { createGround } from '../ground.js';
import * as P from './hillpathplan.js';

export const SHOULDER = 1.5; // the walkable verge each side of a path's own width
export const FLOOR = -40; // the drop beyond every shape (never standable: a rim over 0.3 m is a wall to her)
const BANK = 0.9; // how far the drawn bank rises over a shape's edge
const FOOT_FLAT = 4.5; // the climb starts level: the arrival spot is on the flat

const legs = P.PATHS[0].segs;
const lens = legs.map(([ax, az, bx, bz]) => Math.hypot(bx - ax, bz - az));
/** Metres along the main path at the start of each leg. */
const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));

// A bend folds two strips over each other, and where the next leg is higher the first would end in a step. So every sharp bend is a level landing: both legs stay level for as far as the other's strip reaches (the half width over the sine of the turn), then climb.
const half = P.PATHS[0].w / 2 + SHOULDER;
/** The sine of the turn at the end of leg i, or 0 when the turn is gentler than 45 degrees. */
const turnSin = (/** @type {number} */ i) => {
  const [ax, az, bx, bz] = legs[i], [, , cx, cz] = legs[i + 1];
  const u = [(bx - ax) / lens[i], (bz - az) / lens[i]], v = [(cx - bx) / lens[i + 1], (cz - bz) / lens[i + 1]];
  return u[0] * v[0] + u[1] * v[1] < Math.cos(Math.PI / 4) ? Math.abs(u[0] * v[1] - u[1] * v[0]) : 0;
};
/** How much of leg i is level at its start (a) and at its end (b). */
const flatAt = legs.map((_, i) => ({
  a: i === 0 ? FOOT_FLAT : turnSin(i - 1) ? half / turnSin(i - 1) + 0.3 : 0,
  b: i === legs.length - 1 ? P.LOOKOUT.r + 0.5 : turnSin(i) ? half / turnSin(i) + 0.3 : 0,
}));
const rampM = P.HILL.pathM - flatAt.reduce((a, f) => a + f.a + f.b, 0);
export const RAMP_GRADE = P.HILL.rise / rampM; // the climb's steepest, on its ramps (the landings are level)
/** Breakpoints [s, y] of the climb: level at each landing, one even grade between. */
const profile = (() => {
  /** @type {number[][]} */
  const out = [[0, 0]];
  let y = 0;
  legs.forEach((_, i) => {
    const f = flatAt[i], rs = starts[i] + f.a, re = starts[i] + lens[i] - f.b;
    if (f.a) out.push([rs, y]);
    y += (re - rs) * RAMP_GRADE;
    out.push([re, y]);
    if (f.b) out.push([starts[i] + lens[i], y]);
  });
  return out;
})();
/** The height of the path at `s` metres along the main path. */
export function pathY(/** @type {number} */ s) {
  if (s <= 0) return 0;
  for (let k = 1; k < profile.length; k++) {
    const [s1, y1] = profile[k];
    if (s <= s1) { const [s0, y0] = profile[k - 1]; return s1 === s0 ? y1 : y0 + ((y1 - y0) * (s - s0)) / (s1 - s0); }
  }
  return P.HILL.rise;
}

/** The distance along the main path to the point of it nearest (x, z). */
export function pathS(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity, s = 0;
  legs.forEach(([ax, az, bx, bz], i) => {
    const dx = bx - ax, dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) { best = d; s = starts[i] + lens[i] * t; }
  });
  return s;
}

/** @typedef {{ x0: number, z0: number, x1: number, z1: number, width: number, y0: number, y1: number }} Strip */
/** @typedef {{ x: number, z: number, r: number, y: number }} Disc */

/** A straight run from (x0, z0) to (x1, z1) cut into its level start, its ramp and its level end (`ya` at the start, `yb` at the end). */
function run(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ width, /** @type {number} */ ya, /** @type {number} */ yb, /** @type {number} */ flatA, /** @type {number} */ flatB) {
  const len = Math.hypot(x1 - x0, z1 - z0), at = (/** @type {number} */ d) => [x0 + ((x1 - x0) * d) / len, z0 + ((z1 - z0) * d) / len];
  const cuts = [0, flatA, len - flatB, len], ys = [ya, ya, yb, yb];
  /** @type {Strip[]} */
  const out = [];
  for (let k = 0; k < 3; k++) {
    if (cuts[k + 1] - cuts[k] < 1e-6) continue;
    const [ax, az] = at(cuts[k]), [bx, bz] = at(cuts[k + 1]);
    out.push({ x0: ax, z0: az, x1: bx, z1: bz, width, y0: ys[k], y1: ys[k + 1] });
  }
  return out;
}

export function hillpathGroundSpec() {
  const wide = P.PATHS[0].w + 2 * SHOULDER;
  const strips = legs.flatMap(([x0, z0, x1, z1], i) => run(x0, z0, x1, z1, wide, pathY(starts[i] + flatAt[i].a), pathY(starts[i] + lens[i] - flatAt[i].b), flatAt[i].a, flatAt[i].b));
  /** @type {Disc[]} */
  const discs = [];
  const [cx, cz] = P.SIDE_TRACK.from, [gx, gz] = P.SIDE_TRACK.to;
  const yC = pathY(pathS(cx, cz)), gr = P.HIDDEN_GROVE.r + 1.5, yG = yC + 0.9;
  strips.push(...run(cx, cz, gx, gz, P.SIDE_TRACK.w + 2 * SHOULDER, yC, yG, 3.5, gr)); // the side track: level off the bend, a gentle rise, level into the grove
  discs.push({ x: gx, z: gz, r: gr, y: yG });
  const V = P.VISIBLE_GROVE, vy = pathY(pathS(V.minX, V.maxZ)), vx = (V.minX + V.maxX) / 2 + 0.75;
  strips.push({ x0: vx, z0: V.maxZ + 0.5, x1: vx, z1: V.minZ - 0.5, width: V.maxX - V.minX + 1.5, y0: vy, y1: vy }); // the bamboo's terrace, level
  const T = P.TEAHOUSE, B = P.HILLPATH_BOUNDS;
  const fz0 = T.z - 5, fz1 = B.maxZ + 1; // from behind the tea house to past the south edge
  strips.push({ x0: B.minX + 1, z0: (fz0 + fz1) / 2, x1: B.maxX - 1, z1: (fz0 + fz1) / 2, width: fz1 - fz0, y0: 0, y1: 0 }); // the foot: the yard, and the flat the climb starts from
  discs.push({ x: P.LOOKOUT.x, z: P.LOOKOUT.z, r: P.LOOKOUT.r, y: P.HILL.rise });
  return { base: FLOOR, strips, discs, ceilings: [] };
}
export const HILLPATH_GROUND = createGround(hillpathGroundSpec());

const SPEC = hillpathGroundSpec();
const sm = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The hillside the shapes rise out of: one even slope from the foot to the top, with the valley's sides and the mountain behind rising beyond the bounds (all in the haze). */
const hillside = (/** @type {number} */ x, /** @type {number} */ z) => P.HILL.rise * Math.min(1, Math.max(0, (P.HILLPATH_SPAWN.z + 3 - z) / (P.HILLPATH_SPAWN.z + 3 - P.LOOKOUT.z)))
  + 0.1 * Math.max(0, Math.abs(x) - 38) + 0.22 * Math.max(0, P.LOOKOUT.z - 6 - z) - 0.03 * Math.max(0, z - 66);

const _near = { gap: 0, y: 0 };
/** How far (x, z) is past the nearest walkable shape's edge (negative: on one), and that shape's height there. Reuses one object: read it at once. */
export function nearShape(/** @type {number} */ x, /** @type {number} */ z) {
  let gap = Infinity, yNear = 0;
  for (const s of SPEC.strips) { // square ends, like the walk's own strips
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len = Math.hypot(dx, dz);
    const u = ((x - s.x0) * dx + (z - s.z0) * dz) / len, v = ((x - s.x0) * dz - (z - s.z0) * dx) / len;
    const a = Math.abs(u - len / 2) - len / 2, b = Math.abs(v) - s.width / 2;
    const g = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0);
    if (g < gap) { gap = g; yNear = s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, u / len)); }
  }
  for (const d of SPEC.discs) {
    const g = Math.hypot(x - d.x, z - d.z) - d.r;
    if (g < gap) { gap = g; yNear = d.y; }
  }
  _near.gap = gap; _near.y = yNear;
  return _near;
}

/** The drawn ground's height at (x, z): the walk's own height on a shape, and off it a bank that settles into the hillside. */
export function terrainY(/** @type {number} */ x, /** @type {number} */ z) {
  const { gap, y } = nearShape(x, z);
  if (gap <= 0) return HILLPATH_GROUND.y(x, z);
  const f = sm(2, 12, gap);
  return (y + BANK * sm(0, 2.4, gap)) * (1 - f) + hillside(x, z) * f;
}

/** The distances along leg i where it changes from level to ramp and back (for a ribbon that must bend there). */
export const legBreaks = (/** @type {number} */ i) => [flatAt[i].a, lens[i] - flatAt[i].b].filter((d) => d > 0 && d < lens[i]);
/** The height of the path on leg i, d metres from its start (d may run past either end: the bend's overlap). */
export const legY = (/** @type {number} */ i, /** @type {number} */ d) => pathY(starts[i] + Math.min(lens[i], Math.max(0, d)));

/** The height the drawn ground is laid at: terrainY, a hand lower under the packed-earth path so the path ribbon lies over it whole. */
export function meshY(/** @type {number} */ x, /** @type {number} */ z) {
  const y = terrainY(x, z);
  return y - 0.09 * (1 - sm(0.25, 0.9, P.pathGap(x, z)));
}
